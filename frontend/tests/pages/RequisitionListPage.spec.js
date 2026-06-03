import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import RequisitionListPage from '../../src/pages/RequisitionListPage.vue';

vi.mock('../../src/api', () => ({
  api: {
    listRequisitions: vi.fn(() => Promise.resolve({ items: [
      { id: 'pr-1', prNumber: 'PR-2026-0001', requesterName: 'Rina', departmentName: 'Ops', title: 'Spare parts', status: 'APPROVED' }
    ] })),
  },
}));

describe('RequisitionListPage', () => {
  let wrapper;

  beforeEach(async () => {
    // Provide a RouterLink stub that renders its default slot so link text appears
    wrapper = mount(RequisitionListPage, {
      global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
    });
    // wait for onMounted api call
    await new Promise((r) => setTimeout(r, 0));
  });

  it('renders a table row for each requisition', () => {
    const rows = wrapper.findAll('tbody tr');
    expect(rows.length).toBe(1);
    expect(rows[0].text()).toContain('PR-2026-0001');
    expect(rows[0].text()).toContain('Rina');
  });
});
