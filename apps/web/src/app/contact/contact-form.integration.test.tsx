import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/render-with-intl';
import type { ContactFormState } from './actions';
import { ContactForm } from './contact-form';

const { sendContactEmail } = vi.hoisted(() => ({
  sendContactEmail: vi.fn<(state: ContactFormState, data: FormData) => Promise<ContactFormState>>(),
}));

vi.mock('./actions', () => ({ sendContactEmail }));

const clickSend = () => fireEvent.click(screen.getByRole('button', { name: 'Send project context' }));

const submit = async () => {
  await act(async () => { clickSend(); });
  // The action's result is applied in a following transition.
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
};

describe('contact form states (mocked action, nothing is sent)', () => {
  beforeEach(() => sendContactEmail.mockReset());

  it('groups the optional project fields after the required ones', () => {
    renderWithIntl(<ContactForm />);

    const group = screen.getByRole('group', { name: 'About the project' });
    expect(group.contains(screen.getByRole('textbox', { name: 'Company (optional)' }))).toBe(true);
    expect(group.contains(screen.getByRole('textbox', { name: 'Name' }))).toBe(false);
  });

  it('disables the form while sending', async () => {
    let finish: (state: ContactFormState) => void = () => {};
    sendContactEmail.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    renderWithIntl(<ContactForm />);

    act(() => { clickSend(); });

    const button = await screen.findByRole('button', { name: 'Sending project context…' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).disabled).toBe(true);
    await act(async () => { finish({}); });
  });

  it('keeps entered values and links each error to its field', async () => {
    sendContactEmail.mockResolvedValue({
      fieldErrors: { email: 'Please enter a valid work email address.' },
      error: 'Please check the highlighted fields.',
      values: { name: 'Ada', email: 'not-an-email', message: 'We need help with delivery.' },
    });
    renderWithIntl(<ContactForm />);

    await submit();

    const email = await screen.findByRole('textbox', { name: 'Work email' });
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(email.getAttribute('aria-describedby')).toBe('email-error');
    expect(screen.getByText('Please enter a valid work email address.').id).toBe('email-error');
    expect(screen.getByText('Please check the highlighted fields.').getAttribute('role')).toBe('alert');
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Ada');
  });

  it('replaces the form with a status message after sending', async () => {
    sendContactEmail.mockResolvedValue({ success: true });
    renderWithIntl(<ContactForm />);

    await submit();

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('Project context sent.');
    expect(screen.queryByRole('button', { name: 'Send project context' })).toBeNull();
  });
});
