import React from 'react';
import { PlaceholderPage } from '@/components/placeholder/PlaceholderPage';
import { User } from 'lucide-react';

const IDCardsPage: React.FC = () => {
  return (
    <PlaceholderPage
      title="Student ID Cards"
      description="Generate and manage student identification cards"
      icon={User}
      features={[
        'Design custom ID card templates',
        'Generate individual and batch ID cards',
        'Photo management and cropping',
        'Barcode and QR code integration',
        'Print management and tracking',
        'Digital ID card distribution'
      ]}
    />
  );
};

export default IDCardsPage;