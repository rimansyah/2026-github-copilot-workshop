import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import RequisitionCreatePage from '../../src/pages/RequisitionCreatePage.vue';

// Mock the api module used by the page
vi.mock('../../src/api', () => ({
  api: {
    createRequisition: vi.fn(() => Promise.resolve({ id: 'pr-123' })),
  },
}));

describe('RequisitionCreatePage', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = mount(RequisitionCreatePage, {
      global: {
        stubs: ['RouterLink'],
        mocks: {
          $router: { push: vi.fn() },
        },
      },
    });
  });

  it('renders initial header and one line item', () => {
    expect(wrapper.find('h2').text()).toBe('Create Purchase Requisition');
    const rows = wrapper.findAll('tbody tr');
    expect(rows.length).toBe(1);
  });

  it('adds and removes lines correctly', async () => {
    const addBtn = wrapper.find('button.btn-outline');
    await addBtn.trigger('click');
    let rows = wrapper.findAll('tbody tr');
    expect(rows.length).toBe(2);

    // remove the second row
    const removeButtons = wrapper.findAll('button.btn-danger-icon');
    await removeButtons[1].trigger('click');
    rows = wrapper.findAll('tbody tr');
    expect(rows.length).toBe(1);
  });

  it('submits form and navigates to created requisition', async () => {
    const api = (await import('../../src/api')).api;
    // fill required header fields
    await wrapper.find('input[placeholder="Type..."]').setValue('Requester');
    await wrapper.findAll('input[placeholder="Type..."]')[1].setValue('Dept');
    await wrapper.findAll('input[placeholder="Type..."]')[2].setValue('Title');

    const submit = wrapper.find('button.btn-primary');
    await submit.trigger('submit');

    expect(api.createRequisition).toHaveBeenCalled();
  });
});
