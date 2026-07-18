import { render, screen } from '@testing-library/react';
import { Input } from '@/components/ui/Input';
import { FormField } from './FormField';

describe('FormField', () => {
  it('associates the label with the field and leaves out error wiring when there is no error', () => {
    render(
      <FormField label="Email">
        <Input type="email" />
      </FormField>,
    );

    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('wires aria-invalid and aria-describedby to the visible error message', () => {
    render(
      <FormField label="Email" error="Enter a valid email address">
        <Input type="email" />
      </FormField>,
    );

    const input = screen.getByRole('textbox', { name: 'Email' });
    const errorMessage = screen.getByRole('alert');

    expect(errorMessage).toHaveTextContent('Enter a valid email address');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', errorMessage.id);
  });
});
