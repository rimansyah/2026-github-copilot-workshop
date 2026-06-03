import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import PurchaseOrderCreatePage from '../../src/pages/PurchaseOrderCreatePage.vue';

const mockPush = vi.fn();

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    RouterLink: { template: '<a><slot /></a>' },
    useRouter: () => ({ push: mockPush }),
    useRoute: () => ({ path: '/purchase-orders/new', query: {} }),
  };
});

async function flushAsyncWork() {
  for (let index = 0; index < 4; index += 1) {
    await Promise.resolve();
  }
}
vi.mock('../../src/api', () => ({
  api: {
    listRequisitions: vi.fn(),
    getRequisitionOpenLines: vi.fn(),
    createPurchaseOrder: vi.fn(),
    submitPurchaseOrder: vi.fn(),
  },
}));

describe('PurchaseOrderCreatePage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockPush.mockClear();
    const { api } = await import('../../src/api');

    api.listRequisitions.mockResolvedValue({
      items: [
        { id: 'pr-1', status: 'APPROVED' },
        { id: 'pr-2', status: 'DRAFT' },
      ],
    });

    api.getRequisitionOpenLines.mockResolvedValue({
      requisition: { id: 'pr-1', prNumber: 'PR-2026-0001', status: 'APPROVED' },
      openLines: [
        {
          id: 'pr-line-1',
          lineNo: 1,
          itemCode: 'ITEM-001',
          itemName: 'Safety Helmet',
          qtyRequested: 10,
          qtyAllocated: 2,
          qtyOpenForPo: 8,
          uom: 'PCS',
          estUnitPrice: 100000,
          siteCode: 'WH-JKT',
          requiredDate: null,
        },
      ],
    });

    api.createPurchaseOrder.mockResolvedValue({ id: 'po-1', poNumber: 'PO-2026-0001' });
    api.submitPurchaseOrder.mockResolvedValue({ id: 'po-1', poNumber: 'PO-2026-0001', status: 'SUBMITTED' });
  });

  it('loads approved PR open lines on mount', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(PurchaseOrderCreatePage, {
      global: {
        stubs: ['RouterLink'],
      },
    });

    await flushAsyncWork();

    expect(api.listRequisitions).toHaveBeenCalled();
    expect(api.getRequisitionOpenLines).toHaveBeenCalledWith('pr-1');

    const rows = wrapper.findAll('tbody tr');
    expect(rows.length).toBe(1);
    expect(wrapper.text()).toContain('ITEM-001');
  });

  it('creates draft PO from selected lines', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(PurchaseOrderCreatePage, {
      global: {
        stubs: ['RouterLink'],
      },
    });

    await flushAsyncWork();

    const vendorInput = wrapper.find('input[placeholder="Type..."]');
    await vendorInput.setValue('PT Supplier Jaya');

    await wrapper.find('input[type="checkbox"]').setValue(true);

    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(5);

    await wrapper.find('button.btn-amber').trigger('submit');

    expect(api.createPurchaseOrder).toHaveBeenCalledWith({
      vendorName: 'PT Supplier Jaya',
      lines: [
        {
          prLineId: 'pr-line-1',
          itemCode: 'ITEM-001',
          itemName: 'Safety Helmet',
          qtyOrdered: 5,
          unitPrice: 100000,
          uom: 'PCS',
          siteCode: 'WH-JKT',
          requiredDate: null,
        },
      ],
    });
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'purchase-orders-list' })
    );
  });

  it('shows API validation error from 422 response', async () => {
    const { api } = await import('../../src/api');
    api.createPurchaseOrder.mockRejectedValue({
      status: 422,
      message: 'lines[0]: allocation qty 5 exceeds remaining 3',
    });

    const wrapper = mount(PurchaseOrderCreatePage, {
      global: {
        stubs: ['RouterLink'],
      },
    });

    await flushAsyncWork();

    const vendorInput = wrapper.find('input[placeholder="Type..."]');
    await vendorInput.setValue('PT Supplier Jaya');

    await wrapper.find('input[type="checkbox"]').setValue(true);

    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(5);

    await wrapper.find('button.btn-amber').trigger('submit');

    expect(wrapper.text()).toContain('lines[0]: allocation qty 5 exceeds remaining 3');
  });

  it('shows error when vendor is empty', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(PurchaseOrderCreatePage, {
      global: {
        stubs: ['RouterLink'],
      },
    });

    await flushAsyncWork();

    await wrapper.find('input[type="checkbox"]').setValue(true);

    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(2);

    await wrapper.find('button.btn-amber').trigger('submit');

    expect(wrapper.text()).toContain('Vendor is required');
    expect(api.createPurchaseOrder).not.toHaveBeenCalled();
  });

  it('shows error when selected order qty exceeds remaining qty', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(PurchaseOrderCreatePage, {
      global: {
        stubs: ['RouterLink'],
      },
    });

    await flushAsyncWork();

    const vendorInput = wrapper.find('input[placeholder="Type..."]');
    await vendorInput.setValue('PT Supplier Jaya');

    await wrapper.find('input[type="checkbox"]').setValue(true);

    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(9);

    await wrapper.find('button.btn-amber').trigger('submit');

    expect(wrapper.text()).toContain('order qty 9 exceeds remaining 8');
    expect(api.createPurchaseOrder).not.toHaveBeenCalled();
  });

  it('creates then submits PO when submit button is clicked', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(PurchaseOrderCreatePage, {
      global: {
        stubs: ['RouterLink'],
      },
    });

    await flushAsyncWork();

    const vendorInput = wrapper.find('input[placeholder="Type..."]');
    await vendorInput.setValue('PT Supplier Jaya');

    await wrapper.find('input[type="checkbox"]').setValue(true);

    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(5);

    await wrapper.find('button.btn-primary').trigger('click');

    expect(api.createPurchaseOrder).toHaveBeenCalled();
    expect(api.submitPurchaseOrder).toHaveBeenCalledWith('po-1');
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'purchase-orders-list' })
    );
  });
});
