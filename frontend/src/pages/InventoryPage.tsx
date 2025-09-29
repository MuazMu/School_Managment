import { InventoryManagement } from '@/components/inventory/InventoryManagement';
import { BranchLoadingWrapper } from '@/components/common/BranchLoadingWrapper';

const InventoryPage = () => {
  return (
    <BranchLoadingWrapper loadingMessage="Loading inventory data...">
      <InventoryManagement />
    </BranchLoadingWrapper>
  );
};

export default InventoryPage;