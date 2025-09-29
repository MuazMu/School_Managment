import React from 'react';
import { LucideIcon } from 'lucide-react';

interface ComponentPlaceholderProps {
  title: string;
  description?: string;
  icon: LucideIcon;
}

export const ComponentPlaceholder: React.FC<ComponentPlaceholderProps> = ({
  title,
  description,
  icon: Icon,
}) => {
  return (
    <div className="text-center py-12">
      <Icon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      {description && (
        <p className="text-muted-foreground max-w-md mx-auto">
          {description}
        </p>
      )}
    </div>
  );
};