import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';

import {Button, ButtonLink} from './button';
import {Input, Select} from './input';
import {Pill} from './pill';

describe('atom UI', () => {
  it('Button default primary dan type="button" supaya tidak submit form', () => {
    render(<Button data-testid="x_btn_a">Simpan</Button>);
    const button = screen.getByTestId('x_btn_a');
    expect(button.className).toBe('btn btn-p');
    expect(button.getAttribute('type')).toBe('button');
  });

  it('Button meneruskan varian, ukuran, type, dan class tambahan', () => {
    render(
      <Button variant="neutral" size="sm" type="submit" className="w-full">
        Batal
      </Button>,
    );
    const button = screen.getByRole('button', {name: 'Batal'});
    expect(button.className).toBe('btn btn-n sm w-full');
    expect(button.getAttribute('type')).toBe('submit');
  });

  it('ButtonLink merender link bergaya tombol', () => {
    render(
      <ButtonLink href="/dashboard" variant="outline">
        Kembali
      </ButtonLink>,
    );
    const link = screen.getByRole('link', {name: 'Kembali'});
    expect(link.className).toBe('btn btn-o');
    expect(link.getAttribute('href')).toBe('/dashboard');
  });

  it('Pill memetakan tone, ukuran, dan titik status', () => {
    const {container} = render(
      <Pill tone="red" size="xs" dot>
        Lewat 2 j
      </Pill>,
    );
    const pill = container.querySelector('span.pill');
    expect(pill?.className).toBe('pill p-red xs');
    expect(pill?.querySelector('.dot')).not.toBeNull();
  });

  it('Input dan Select memakai class prototipe dan ukuran kecil', () => {
    render(
      <>
        <Input aria-label="Tanggal" size="sm" />
        <Select aria-label="Periode">
          <option>7 hari</option>
        </Select>
      </>,
    );
    expect(screen.getByLabelText('Tanggal').className).toBe('inp sm');
    expect(screen.getByLabelText('Periode').className).toBe('sel');
  });
});
