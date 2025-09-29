from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, JSON, Numeric, Date, Time
from sqlalchemy.orm import relationship
from .base import TenantBaseModel
from typing import Dict, Any, List
import enum


class Class(TenantBaseModel):
    """Class/Grade model."""
    
    __tablename__ = "classes"
    
    name = Column(String(100), nullable=False)  # e.g., "Grade 10", "Class 5A"
    section = Column(String(10))  # e.g., "A", "B", "C"
    grade_level = Column(Integer)  # 1, 2, 3, etc.
    academic_year = Column(String(20), nullable=False)  # e.g., "2023-2024"
    
    # Capacity and enrollment
    max_capacity = Column(Integer, default=30)
    current_enrollment = Column(Integer, default=0)
    
    # Class details
    classroom = Column(String(50))  # Room number/name
    schedule = Column(JSON, default=dict)  # Weekly schedule
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Relationships
    organization = relationship("Organization", back_populates="classes")
    enrollments = relationship("Enrollment", back_populates="class_", cascade="all, delete-orphan")
    class_teachers = relationship("ClassTeacher", back_populates="class_", cascade="all, delete-orphan")
    subjects = relationship("Subject", back_populates="class_", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Class(id={self.id}, name='{self.name}', section='{self.section}')>"
    
    @property
    def full_name(self) -> str:
        """Get full class name with section."""
        return f"{self.name} {self.section}" if self.section else self.name
    
    @property
    def available_seats(self) -> int:
        """Get number of available seats."""
        return max(0, self.max_capacity - self.current_enrollment)


class Subject(TenantBaseModel):
    """Subject model."""
    
    __tablename__ = "subjects"
    
    name = Column(String(100), nullable=False)
    code = Column(String(20), nullable=False)  # Subject code
    description = Column(Text)
    
    # Academic details
    class_id = Column(Integer, ForeignKey("classes.id"), nullable=False)
    credits = Column(Integer, default=1)
    
    # Subject type
    subject_type = Column(String(20), default="core")  # core, elective, extra_curricular
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Relationships
    class_ = relationship("Class", back_populates="subjects")
    subject_teachers = relationship("SubjectTeacher", back_populates="subject", cascade="all, delete-orphan")
    grades = relationship("Grade", back_populates="subject", cascade="all, delete-orphan")
    assignments = relationship("Assignment", back_populates="subject", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Subject(id={self.id}, name='{self.name}', code='{self.code}')>"


class Enrollment(TenantBaseModel):
    """Student enrollment in classes."""
    
    __tablename__ = "enrollments"
    
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id"), nullable=False)
    
    enrollment_date = Column(Date, nullable=False)
    completion_date = Column(Date)
    
    # Status
    status = Column(String(20), default="active")  # active, completed, dropped, transferred
    
    # Academic performance
    final_grade = Column(String(5))  # A+, A, B+, etc.
    gpa = Column(Numeric(3, 2))  # Grade Point Average
    
    # Relationships
    student = relationship("Student", back_populates="enrollments")
    class_ = relationship("Class", back_populates="enrollments")
    
    def __repr__(self):
        return f"<Enrollment(student_id={self.student_id}, class_id={self.class_id})>"


class ClassTeacher(TenantBaseModel):
    """Assignment of teachers to classes."""
    
    __tablename__ = "class_teachers"
    
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id"), nullable=False)
    
    # Assignment details
    assignment_date = Column(Date, nullable=False)
    end_date = Column(Date)
    
    # Role in class
    role = Column(String(20), default="class_teacher")  # class_teacher, assistant_teacher
    is_primary = Column(Boolean, default=False)  # Primary class teacher
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Relationships
    teacher = relationship("Teacher", back_populates="class_assignments")
    class_ = relationship("Class", back_populates="class_teachers")
    
    def __repr__(self):
        return f"<ClassTeacher(teacher_id={self.teacher_id}, class_id={self.class_id})>"


class SubjectTeacher(TenantBaseModel):
    """Assignment of teachers to subjects."""
    
    __tablename__ = "subject_teachers"
    
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    
    # Assignment details
    assignment_date = Column(Date, nullable=False)
    end_date = Column(Date)
    
    # Teaching load
    weekly_hours = Column(Integer, default=1)
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Relationships
    teacher = relationship("Teacher", back_populates="subject_assignments")
    subject = relationship("Subject", back_populates="subject_teachers")
    
    def __repr__(self):
        return f"<SubjectTeacher(teacher_id={self.teacher_id}, subject_id={self.subject_id})>"


class Grade(TenantBaseModel):
    """Student grades/marks."""
    
    __tablename__ = "grades"
    
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    
    # Grade details
    assessment_type = Column(String(50), nullable=False)  # exam, quiz, assignment, project
    assessment_name = Column(String(100), nullable=False)
    assessment_date = Column(Date, nullable=False)
    
    # Marks
    marks_obtained = Column(Numeric(6, 2), nullable=False)
    total_marks = Column(Numeric(6, 2), nullable=False)
    
    # Grade
    letter_grade = Column(String(5))  # A+, A, B+, etc.
    grade_points = Column(Numeric(3, 2))  # GPA points
    
    # Additional details
    comments = Column(Text)
    is_final = Column(Boolean, default=False)
    
    # Relationships
    student = relationship("Student", back_populates="grades")
    subject = relationship("Subject", back_populates="grades")
    
    def __repr__(self):
        return f"<Grade(student_id={self.student_id}, subject_id={self.subject_id}, marks={self.marks_obtained}/{self.total_marks})>"
    
    @property
    def percentage(self) -> float:
        """Calculate percentage."""
        if self.total_marks > 0:
            return (self.marks_obtained / self.total_marks) * 100
        return 0.0


class Assignment(TenantBaseModel):
    """Assignments and homework."""
    
    __tablename__ = "assignments"
    
    title = Column(String(200), nullable=False)
    description = Column(Text)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    
    # Assignment details
    assignment_date = Column(Date, nullable=False)
    due_date = Column(Date, nullable=False)
    submission_type = Column(String(20), default="online")  # online, offline, both
    
    # Grading
    total_marks = Column(Numeric(6, 2), default=100)
    
    # File attachments
    attachments = Column(JSON, default=list)  # List of file URLs
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Relationships
    subject = relationship("Subject", back_populates="assignments")
    submissions = relationship("AssignmentSubmission", back_populates="assignment", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Assignment(id={self.id}, title='{self.title}', due_date={self.due_date})>"


class AssignmentSubmission(TenantBaseModel):
    """Student assignment submissions."""
    
    __tablename__ = "assignment_submissions"
    
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    
    # Submission details
    submitted_at = Column(DateTime, nullable=False)
    submission_text = Column(Text)
    attachments = Column(JSON, default=list)  # List of file URLs
    
    # Grading
    marks_obtained = Column(Numeric(6, 2))
    feedback = Column(Text)
    graded_at = Column(DateTime)
    graded_by = Column(Integer, ForeignKey("teachers.id"))
    
    # Status
    status = Column(String(20), default="submitted")  # submitted, graded, returned
    is_late = Column(Boolean, default=False)
    
    # Relationships
    assignment = relationship("Assignment", back_populates="submissions")
    student = relationship("Student")
    grader = relationship("Teacher")
    
    def __repr__(self):
        return f"<AssignmentSubmission(assignment_id={self.assignment_id}, student_id={self.student_id})>"