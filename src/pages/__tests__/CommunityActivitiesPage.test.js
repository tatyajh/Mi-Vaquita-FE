import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CommunityActivitiesPage from '../CommunityActivitiesPage';
import * as api from '../../services/CommunityService';

jest.mock('../../services/CommunityService');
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
