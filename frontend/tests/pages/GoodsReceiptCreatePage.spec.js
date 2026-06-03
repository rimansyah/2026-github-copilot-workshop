import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import GoodsReceiptCreatePage from '../../src/pages/GoodsReceiptCreatePage.vue';

const mockPush = vi.fn();

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    RouterLink: { template: '<a><slot /></a>' },
    useRouter: () => ({ push: mockPush }),
  };
});

async function flushAsyncWork() {
  for (let index = 0; index < 4; index += 1) {
    await Promise.resolve();
  }
}

vi.mock('../../src/api', () => ({
  api: {
    listPurchaseOrders: vi.fn(),
    getPurchaseOrderOpenLines: vi.fn(),
    createGoodsReceipt: vi.fn(),
    postGoodsReceipt: vi.fn(),
  },
}));

describe('GoodsReceiptCreatePage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockPush.mockClear();

    const { api } = await import('../../src/api');

    api.listPurchaseOrders.mockResolvedValue({
      items: [
        { id: 'po-1', poNumber: 'PO-2026-0001', vendorName: 'PT Supplier Jaya', status: 'SUBMITTED' },
        { id: 'po-2', poNumber: 'PO-2026-0002', vendorName: 'PT Supplier Dua', status: 'DRAFT' },
      ],
    });

    api.getPurchaseOrderOpenLines.mockResolvedValue({
      purchaseOrder: { id: 'po-1', poNumber: 'PO-2026-0001', status: 'SUBMITTED' },
      openLines: [
        {
          id: 'po-line-1',
          lineNo: 1,
          itemCode: 'BRG-6205',
          itemName: 'Bearing 6205',
          qtyOrdered: 10,
          qtyReceived: 2,
          qtyOpenForGr: 8,
          uom: 'PCS',
          unitPrice: 83000,
          siteCode: 'JKT-PLANT',
          requiredDate: null,
        },
      ],
    });

    api.createGoodsReceipt.mockResolvedValue({ id: 'gr-1', grNumber: 'GR-2026-0002' });
    api.postGoodsReceipt.mockResolvedValue({ id: 'gr-1', grNumber: 'GR-2026-0002', status: 'POSTED' });
  });

  it('loads submitted purchase orders on mount', async () => {
    const { api } = await import('../../src/api');
    mount(GoodsReceiptCreatePage, {
      global: { stubs: ['RouterLink'] },
    });

    await flushAsyncWork();

    expect(api.listPurchaseOrders).toHaveBeenCalled();
  });

  it('creates draft GR from selected PO lines', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(GoodsReceiptCreatePage, {
      global: { stubs: ['RouterLink'] },
    });

    await flushAsyncWork();

    const poSelect = wrapper.find('select');
    await poSelect.setValue('po-1');
    await flushAsyncWork();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(3);

    await wrapper.find('button.btn-amber').trigger('submit');

    expect(api.createGoodsReceipt).toHaveBeenCalledWith(
      expect.objectContaining({
        poId: 'po-1',
        lines: [
          {
            poLineId: 'po-line-1',
            qtyReceived: 3,
            actualSiteCode: 'JKT-PLANT',
          },
        ],
      })
    );

    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'goods-receipts-list' })
    );
  });

  it('shows validation error when receive qty exceeds open qty', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(GoodsReceiptCreatePage, {
      global: { stubs: ['RouterLink'] },
    });

    await flushAsyncWork();

    await wrapper.find('select').setValue('po-1');
    await flushAsyncWork();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(9);

    await wrapper.find('button.btn-amber').trigger('submit');

    expect(wrapper.text()).toContain('receive qty 9 exceeds open qty 8');
    expect(api.createGoodsReceipt).not.toHaveBeenCalled();
  });

  it('creates and posts GR when create-post button is clicked', async () => {
    const { api } = await import('../../src/api');
    const wrapper = mount(GoodsReceiptCreatePage, {
      global: { stubs: ['RouterLink'] },
    });

    await flushAsyncWork();

    await wrapper.find('select').setValue('po-1');
    await flushAsyncWork();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue(2);

    await wrapper.find('button.btn-primary').trigger('click');

    expect(api.createGoodsReceipt).toHaveBeenCalled();
    expect(api.postGoodsReceipt).toHaveBeenCalledWith('gr-1');
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'goods-receipts-list' })
    );
  });
});
