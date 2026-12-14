import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CommunityActivitiesPage from '../CommunityActivitiesPage';
import * as api from '../../services/CommunityService';
import { getUserById } from '../../services/UsersService';

jest.mock('../../services/CommunityService');
jest.mock('../../services/UsersService', () => ({ getUserById: jest.fn() }));
jest.mock('../../services/FriendsService', () => ({ getFriends: async () => [] }));
jest.mock('../../services/NatilleraService', () => ({ listNatilleras: async () => [] }));

const activity = {
  id: 12,
  type: 'sale',
  status: 'draft',
  name: 'Venta del barrio',
  event_on: '2027-02-05',
  budget: '250.00',
  description: 'Venta en el parque',
  participants: [],
};

function openActivity() {
  render(
    <MemoryRouter initialEntries={['/activities/12']}>
      <Routes>
        <Route path="/activities/:activityId" element={<CommunityActivitiesPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => jest.resetAllMocks());

it('loads the saved details in the editor and refreshes the detail after saving', async () => {
  api.getActivity
    .mockResolvedValueOnce({ ...activity, canEdit: true })
    .mockResolvedValueOnce({ ...activity, canEdit: true, name: 'Venta comunitaria' });
  api.updateActivity.mockResolvedValue({ id: activity.id });

  openActivity();
  fireEvent.click(await screen.findByRole('button', { name: 'Editar actividad' }));
  const dialog = within(screen.getByRole('dialog'));
  const name = dialog.getByLabelText(/Nombre de la actividad/);

  expect(name.value).toBe(activity.name);
  expect(dialog.getByLabelText(/Fecha/).value).toBe(activity.event_on);
  fireEvent.change(name, { target: { value: 'Venta comunitaria' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Guardar' }));

  expect(await screen.findByText('Venta comunitaria')).toBeTruthy();
  expect(api.updateActivity).toHaveBeenCalledWith('12', {
    name: 'Venta comunitaria',
    eventOn: activity.event_on,
    budget: activity.budget,
    description: activity.description,
  });
  expect(api.getActivity).toHaveBeenCalledTimes(2);
});

it('hides the editor when the API denies editing', async () => {
  api.getActivity.mockResolvedValue({ ...activity, canEdit: false });

  openActivity();
  await screen.findByText(activity.name);
  expect(screen.queryByRole('button', { name: 'Editar actividad' })).toBeNull();
});

it('confirms the draw inside the page and sends the request once', async () => {
  const draft = { ...activity, type: 'secret_santa', effective_owner: 42 };
  localStorage.setItem('user', JSON.stringify({ id: 42 }));
  api.getActivity
    .mockResolvedValueOnce(draft)
    .mockResolvedValueOnce({ ...draft, status: 'drawn' });
  api.drawActivity.mockResolvedValue({ status: 'drawn' });

  try {
    openActivity();
    fireEvent.click(await screen.findByRole('button', { name: 'Sortear y notificar' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Confirmar sorteo' }));
    expect(api.drawActivity).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole('button', { name: 'Realizar sorteo' }));

    await screen.findByText('Sorteo realizado y notificaciones procesadas.');
    expect(api.drawActivity).toHaveBeenCalledTimes(1);
    expect(api.drawActivity).toHaveBeenCalledWith('12');
  } finally {
    localStorage.removeItem('user');
  }
});

it('warns about shared contacts before allowing the organizer to draw', async () => {
  localStorage.setItem('user', JSON.stringify({ id: 42 }));
  const draft = {
    ...activity,
    type: 'secret_santa',
    effective_owner: 42,
    participants: [
      { id: 1, name: 'Ana', user_email: 'ANA@example.test', phone: '+57 300 111 2233' },
      { id: 2, name: 'Ana invitada', guest_email: 'ana@example.test', phone: '3001112233' },
      { id: 3, name: 'Eva' },
      { id: 4, name: 'Julia' },
    ],
  };
  api.getActivity
    .mockResolvedValueOnce(draft)
    .mockResolvedValueOnce({ ...draft, status: 'drawn' });
  api.drawActivity.mockResolvedValue({ status: 'drawn' });
  try {
    openActivity();
    const open = await screen.findByRole('button', { name: 'Sortear y notificar' });
    fireEvent.click(open);
    const dialog = within(screen.getByRole('dialog', { name: 'Confirmar sorteo' }));
    expect(dialog.getByText('Correo: Ana, Ana invitada')).toBeTruthy();
    expect(dialog.getByText('WhatsApp: Ana, Ana invitada')).toBeTruthy();
    expect(dialog.getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(dialog.getByRole('button', { name: 'Cancelar' }));
    expect(api.drawActivity).not.toHaveBeenCalled();
    fireEvent.click(open);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sortear de todos modos' }));
    await screen.findByText('Sorteo realizado y notificaciones procesadas.');
    expect(api.drawActivity).toHaveBeenCalledTimes(1);
  } finally {
    localStorage.removeItem('user');
  }
});

it('asks whether the organizer is playing and catches a manual copy of their own contact', async () => {
  localStorage.setItem('user', JSON.stringify({ id: 42, email: 'ana@example.test' }));
  api.listActivities.mockResolvedValue([]);
  api.getActivity.mockResolvedValue({ ...activity, id: 12 });
  api.createActivity.mockResolvedValue({ id: 12 });
  getUserById.mockResolvedValue({ email: 'ana@example.test', phone: '+57 300 111 2233' });

  try {
    render(
      <MemoryRouter initialEntries={['/activities']}>
        <Routes>
          <Route path="/activities" element={<CommunityActivitiesPage />} />
          <Route path="/activities/:activityId" element={<CommunityActivitiesPage />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Nueva actividad' }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByLabelText(/Nombre de la actividad/), { target: { value: 'Sorteo de prueba' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Guardar' }));
    await dialog.findByText('Indica si tú también vas a participar.');
    fireEvent.click(dialog.getByRole('radio', { name: 'No, solo voy a organizar' }));
    fireEvent.change(dialog.getByLabelText('Nombre del invitado'), { target: { value: 'Ana invitada' } });
    fireEvent.change(dialog.getByLabelText('WhatsApp'), { target: { value: '3001112233' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Guardar' }));
    await dialog.findByText(/Estos invitados tienen tu mismo contacto/);
    expect(api.createGuest).not.toHaveBeenCalled();
    expect(api.createActivity).not.toHaveBeenCalled();

    fireEvent.change(dialog.getByLabelText('Nombre del invitado'), { target: { value: '' } });
    fireEvent.change(dialog.getByLabelText('WhatsApp'), { target: { value: '' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Guardar' }));
    await screen.findByText(activity.name);
    expect(api.createActivity).toHaveBeenCalledWith(expect.objectContaining({
      includeOrganizer: false,
      participants: [],
    }));
  } finally {
    localStorage.removeItem('user');
  }
});

it('lets the organizer resend a registered participant’s account link after the draw', async () => {
  localStorage.setItem('user', JSON.stringify({ id: 42 }));
  api.getActivity.mockResolvedValue({
    ...activity,
    type: 'secret_santa',
    status: 'drawn',
    effective_owner: 42,
    participants: [{ id: 27, name: 'Melisa', user_id: 13, phone: '3117817936' }],
  });

  try {
    openActivity();
    const button = await screen.findByRole('link', { name: 'Reenviar enlace por WhatsApp' });
    const href = new URL(button.href);
    expect(href.origin).toBe('https://wa.me');
    expect(href.pathname).toBe('/573117817936');
    expect(href.searchParams.get('text')).toContain('Para: Melisa');
    expect(href.searchParams.get('text')).toContain('/actividades/12/privado?acceso=cuenta');
  } finally {
    localStorage.removeItem('user');
  }
});
