"""
Database Security Layer
Implements SQL injection prevention and secure database operations
"""
from sqlalchemy import create_engine, text, event, pool
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import Session, sessionmaker, DeclarativeBase
from sqlalchemy.engine import Engine
from typing import AsyncGenerator, Optional, Any, Dict
import logging
import re
from contextlib import asynccontextmanager
from ..config import settings
import asyncpg


logger = logging.getLogger(__name__)


class SecureDatabase:
    """
    Secure database connection manager with SQL injection prevention
    """

    def __init__(self):
        self.engine = None
        self.async_session = None
        self._setup_engine()

    def _setup_engine(self):
        """
        Setup database engine with security configurations
        """
        # Database URL with SSL requirement
        database_url = settings.DATABASE_URL.get_secret_value()

        # Add SSL parameters if not SQLite
        if not database_url.startswith("sqlite"):
            if "?" not in database_url:
                database_url += "?"
            else:
                database_url += "&"

            if settings.DATABASE_SSL_REQUIRE:
                database_url += "sslmode=require"

        # Create async engine with security settings
        self.engine = create_async_engine(
            database_url,
            echo=settings.DATABASE_ECHO,  # False in production
            pool_size=settings.DATABASE_POOL_SIZE,
            max_overflow=settings.DATABASE_MAX_OVERFLOW,
            pool_timeout=settings.DATABASE_POOL_TIMEOUT,
            pool_recycle=3600,  # Recycle connections every hour
            pool_pre_ping=True,  # Test connections before using
        )

        # Create session factory
        self.async_session = async_sessionmaker(
            self.engine,
            class_=AsyncSession,
            expire_on_commit=False,
            autocommit=False,
            autoflush=False
        )

    async def get_session(self) -> AsyncGenerator[AsyncSession, None]:
        """
        Get database session with automatic cleanup
        """
        async with self.async_session() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
            finally:
                await session.close()

    @staticmethod
    def validate_query_params(params: Dict[str, Any]) -> Dict[str, Any]:
        """
        Validate and sanitize query parameters
        """
        sanitized = {}
        for key, value in params.items():
            # Validate key names
            if not re.match(r'^[a-zA-Z_][a-zA-Z0-9_]*$', key):
                raise ValueError(f"Invalid parameter name: {key}")

            # Sanitize string values
            if isinstance(value, str):
                # Check for SQL injection patterns
                sql_patterns = [
                    r"(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE)\b)",
                    r"(--|\||;|\/\*|\*\/|xp_|sp_|0x)",
                    r"(\bOR\b.*=.*)",
                    r"(\bAND\b.*=.*)"
                ]

                for pattern in sql_patterns:
                    if re.search(pattern, value, re.IGNORECASE):
                        raise ValueError(f"Potential SQL injection in parameter: {key}")

            sanitized[key] = value

        return sanitized

    @staticmethod
    def create_parameterized_query(query: str, params: Dict[str, Any]) -> tuple:
        """
        Create parameterized query to prevent SQL injection
        """
        # Validate the base query doesn't contain obvious injections
        if re.search(r'(;|--|\||\/\*|\*\/)', query):
            raise ValueError("Query contains suspicious characters")

        # Validate parameters
        safe_params = SecureDatabase.validate_query_params(params)

        return query, safe_params

    async def execute_safe_query(
        self,
        query: str,
        params: Optional[Dict[str, Any]] = None
    ) -> Any:
        """
        Execute query with SQL injection prevention
        """
        if params:
            query, safe_params = self.create_parameterized_query(query, params)
        else:
            safe_params = {}

        async with self.async_session() as session:
            try:
                result = await session.execute(text(query), safe_params)
                await session.commit()
                return result
            except Exception as e:
                await session.rollback()
                logger.error(f"Database query error: {str(e)}")
                raise


class SecureBaseModel(DeclarativeBase):
    """
    Base model with security features
    """
    pass


# SQL Injection Prevention Middleware
class SQLInjectionValidator:
    """
    Middleware to validate all database queries
    """

    @staticmethod
    def validate_identifier(identifier: str) -> str:
        """
        Validate database identifiers (table names, column names)
        """
        if not re.match(r'^[a-zA-Z_][a-zA-Z0-9_]*$', identifier):
            raise ValueError(f"Invalid identifier: {identifier}")
        return identifier

    @staticmethod
    def validate_value(value: Any) -> Any:
        """
        Validate values for SQL queries
        """
        if isinstance(value, str):
            # Escape single quotes
            value = value.replace("'", "''")

            # Check for dangerous patterns
            dangerous_patterns = [
                r"<script",
                r"javascript:",
                r"on\w+\s*=",
                r"eval\(",
                r"expression\("
            ]

            for pattern in dangerous_patterns:
                if re.search(pattern, value, re.IGNORECASE):
                    raise ValueError("Value contains dangerous content")

        return value

    @staticmethod
    def create_safe_where_clause(conditions: Dict[str, Any]) -> tuple:
        """
        Create safe WHERE clause with parameterized queries
        """
        where_parts = []
        params = {}

        for column, value in conditions.items():
            safe_column = SQLInjectionValidator.validate_identifier(column)
            param_name = f"param_{column}"

            if value is None:
                where_parts.append(f"{safe_column} IS NULL")
            elif isinstance(value, (list, tuple)):
                # Handle IN clause
                placeholders = []
                for i, v in enumerate(value):
                    param_key = f"{param_name}_{i}"
                    params[param_key] = SQLInjectionValidator.validate_value(v)
                    placeholders.append(f":{param_key}")
                where_parts.append(f"{safe_column} IN ({','.join(placeholders)})")
            else:
                params[param_name] = SQLInjectionValidator.validate_value(value)
                where_parts.append(f"{safe_column} = :{param_name}")

        where_clause = " AND ".join(where_parts)
        return where_clause, params


# Connection pool security
class SecureConnectionPool:
    """
    Secure connection pool management
    """

    def __init__(self):
        self.pool = None
        self._initialize_pool()

    async def _initialize_pool(self):
        """
        Initialize secure connection pool
        """
        database_url = settings.DATABASE_URL.get_secret_value()

        # Parse PostgreSQL URL for asyncpg
        if database_url.startswith("postgresql://"):
            # Convert to asyncpg format
            database_url = database_url.replace("postgresql://", "postgres://")

        self.pool = await asyncpg.create_pool(
            database_url,
            min_size=10,
            max_size=settings.DATABASE_POOL_SIZE,
            max_queries=50000,
            max_inactive_connection_lifetime=300,
            command_timeout=60,
            ssl='require' if settings.DATABASE_SSL_REQUIRE else None
        )

    async def acquire(self):
        """
        Acquire connection from pool
        """
        return await self.pool.acquire()

    async def release(self, connection):
        """
        Release connection back to pool
        """
        await self.pool.release(connection)

    async def close(self):
        """
        Close connection pool
        """
        if self.pool:
            await self.pool.close()


# Database audit logging
class DatabaseAuditLogger:
    """
    Log all database operations for security audit
    """

    @staticmethod
    def log_query(query: str, params: Dict[str, Any], user_id: Optional[str] = None):
        """
        Log database query for audit
        """
        # Remove sensitive data from logs
        safe_params = {k: "***" if "password" in k.lower() else v
                      for k, v in params.items()}

        logger.info(f"Database Query - User: {user_id}, Query: {query}, Params: {safe_params}")

    @staticmethod
    def log_modification(
        table: str,
        operation: str,
        record_id: Any,
        user_id: Optional[str] = None
    ):
        """
        Log data modification operations
        """
        logger.info(
            f"Data Modification - User: {user_id}, Table: {table}, "
            f"Operation: {operation}, Record: {record_id}"
        )


# Encryption for sensitive fields
class FieldEncryption:
    """
    Field-level encryption for sensitive data
    """

    def __init__(self):
        from cryptography.fernet import Fernet
        # Use encryption key from settings
        key = settings.ENCRYPTION_KEY.get_secret_value().encode()[:32]
        # Pad key if necessary
        key = key.ljust(32, b'0')
        import base64
        self.cipher = Fernet(base64.urlsafe_b64encode(key))

    def encrypt(self, value: str) -> str:
        """
        Encrypt sensitive value
        """
        if not value:
            return value
        return self.cipher.encrypt(value.encode()).decode()

    def decrypt(self, encrypted_value: str) -> str:
        """
        Decrypt sensitive value
        """
        if not encrypted_value:
            return encrypted_value
        return self.cipher.decrypt(encrypted_value.encode()).decode()


# Create singleton instances
secure_db = SecureDatabase()
field_encryptor = FieldEncryption()
audit_logger = DatabaseAuditLogger()
sql_validator = SQLInjectionValidator()


# Export
__all__ = [
    'secure_db',
    'SecureDatabase',
    'SecureBaseModel',
    'SQLInjectionValidator',
    'SecureConnectionPool',
    'DatabaseAuditLogger',
    'FieldEncryption',
    'field_encryptor',
    'audit_logger',
    'sql_validator'
]