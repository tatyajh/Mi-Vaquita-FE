import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Card, Chip, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import * as api from '../services/CommunityService';
import { formatCurrency as cop } from '../utils/currency';
import '../styles/FeaturePages.css';
import { MILK_BAG_RADIUS } from '../utils/shape';

export default function PrivateActivityPage() {
  const { activityId } = useParams();
  const [params] = useSearchParams();
  const [access, setAccess] = useState(() => {
    if (params.get('acceso') === 'invitado') return 'guest';
    if (params.get('acceso') === 'cuenta') return 'account';
    if (localStorage.getItem('token')) return 'account';
    return localStorage.getItem('guestAccessToken') ? 'guest' : null;
  });
  const [activity, setActivity] = useState(null);
  const [error, setError] = useState('');
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [linkMessage, setLinkMessage] = useState('');
  const loginUrl = `/login?volver=${encodeURIComponent(`/actividades/${activityId}/privado`)}`;

  useEffect(() => {
    let active = true;
    setActivity(null);
    setError('');
    if (access) {
      api.getPrivateActivity(activityId, access)
        .then(result => { if (active) setActivity(result); })
        .catch(e => {
          if (!active) return;
          if (access === 'account' && e.response?.status === 404) {
            setError('Esta cuenta no figura como participante de la actividad. Revisa que hayas entrado con la cuenta que se agregó al sorteo.');
          } else if (!e.response) {
            setError('No pudimos conectar con la actividad. Inténtalo de nuevo.');
          } else {
            setError('Tu acceso venció o no corresponde a esta actividad. Vuelve a identificarte.');
          }
        });
    }
    return () => { active = false; };
  }, [activityId, access, attempt]);

  const openAsGuest = async event => {
    event.preventDefault();
    if (!identifier.trim() || !/^\d{4,8}$/.test(pin)) {
      setError('Escribe tu correo o WhatsApp y tu PIN de 4 a 8 números.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await api.accessPrivateActivity(activityId, identifier.trim(), pin);
      localStorage.setItem('guestAccessToken', result.accessToken);
      setPin('');
      setAccess('guest');
      setAttempt(value => value + 1);
    } catch (e) {
      setError(e.response?.data?.message || 'No pudimos abrir tu asignación.');
    } finally {
      setBusy(false);
    }
  };

  const linkToAccount = async () => {
    if (!window.confirm('¿Vincular esta participación a tu cuenta? Se conservará la asignación y el acceso anterior de invitado dejará de funcionar.')) return;
    setBusy(true);
    setError('');
    try {
      await api.linkParticipation(activityId, localStorage.getItem('guestAccessToken'));
      localStorage.removeItem('guestAccessToken');
      setShowGuestForm(false);
      setLinkMessage('Participación vinculada a tu cuenta.');
      setAccess('account');
      setAttempt(value => value + 1);
    } catch (e) {
      setError(e.response?.data?.message || 'No pudimos vincular la participación.');
    } finally {
      setBusy(false);
    }
  };

  const guestForm = <Box component="form" onSubmit={openAsGuest}>
    <Stack spacing={2}>
      <TextField label="Correo o WhatsApp de la invitación" value={identifier}
        onChange={e => setIdentifier(e.target.value)} autoComplete="username" required />
      <TextField label="PIN" type="password" value={pin} autoComplete="current-password"
        inputProps={{ inputMode: 'numeric', maxLength: 8 }}
        onChange={e => setPin(e.target.value.replace(/\D/g, ''))} required />
      <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Ingresando…' : 'Ver mi asignación'}</Button>
    </Stack>
  </Box>;

  return <Box className="mv-page"><Box sx={{ maxWidth: 720, mx: 'auto', p: { xs: 2, md: 5 } }}>
    {linkMessage && <Alert severity="success" sx={{ mb: 2 }}>{linkMessage}</Alert>}
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    {access && !activity && !error && <Box sx={{ textAlign: 'center', p: 6 }}><CircularProgress color="success" /></Box>}
    {!activity && (!access || error) && <Card sx={{ p: { xs: 3, sm: 5 }, borderRadius: MILK_BAG_RADIUS }}>
      <Stack spacing={2}>
        <Typography variant="h5">Consultar mi amigo secreto</Typography>
        <Typography color="text.secondary">Si tienes cuenta de La Vaquichanchi, entra con tu correo y contraseña. El PIN es para invitados sin cuenta.</Typography>
        <Button variant="contained" component={Link} to={loginUrl}>
          {localStorage.getItem('token') ? 'Entrar con otra cuenta' : 'Entrar con mi cuenta'}
        </Button>
        <Button onClick={() => setShowGuestForm(value => !value)}>
          {showGuestForm ? 'Ocultar acceso con PIN' : 'Soy invitado sin cuenta'}
        </Button>
        {showGuestForm && guestForm}
      </Stack>
    </Card>}
    {activity && <>
      <Box className="mv-page-banner"><Box><Typography component="h1">{activity.name}</Typography>
        <Typography>{activity.type === 'secret_santa' ? 'Tu asignación privada' : 'Tu actividad privada'}</Typography></Box></Box>
      <Card sx={{ p: { xs: 3, sm: 5 }, borderRadius: MILK_BAG_RADIUS, textAlign: 'center', boxShadow: 'none' }}>
        <Chip color="success" label={['drawn', 'closed'].includes(activity.status) ? 'Sorteo realizado' : 'Pendiente'} />
        {activity.myRecipient ? <>
          <Typography sx={{ mt: 3 }} color="text.secondary">Te tocó regalarle a</Typography>
          <Typography variant="h3" color="accentGreen.dark" sx={{ my: 2 }}>{activity.myRecipient.name}</Typography>
        </> : activity.isOrganizer && !activity.isParticipant ? (
          <Stack spacing={2} sx={{ my: 3 }}>
            <Typography>Tu cuenta organiza la actividad. Si antes viste tu asignación con un PIN, puedes recuperar esa participación.</Typography>
            <Button variant="outlined" onClick={() => setShowGuestForm(value => !value)}>
              {showGuestForm ? 'Ocultar acceso con PIN' : 'Recuperar mi participación con PIN'}
            </Button>
            {showGuestForm && guestForm}
          </Stack>
        ) : ['drawn', 'closed'].includes(activity.status) ? (
          <Typography sx={{ my: 3 }}>No encontramos una asignación para tu cuenta. Revisa los participantes desde la actividad.</Typography>
        ) : <Typography sx={{ my: 4 }}>Tu asignación aparecerá aquí cuando se realice el sorteo.</Typography>}
        {activity.isOrganizer && <Button component={Link} to={`/activities/${activityId}`} sx={{ mt: 2 }}>
          Administrar actividad
        </Button>}
        {access === 'guest' && activity.myRecipient && localStorage.getItem('token') &&
          <Stack spacing={1} sx={{ my: 2 }}>
            <Typography variant="body2">Si esta participación es tuya, puedes vincularla a tu cuenta para entrar sin PIN.</Typography>
            <Button variant="outlined" disabled={busy} onClick={linkToAccount}>Vincular esta participación a mi cuenta</Button>
          </Stack>}
        {activity.budget && <Typography>Presupuesto orientativo: <b>{cop(activity.budget)}</b></Typography>}
        <Alert severity="info" sx={{ mt: 3, textAlign: 'left' }}>Esta información es privada. No compartas tu PIN.</Alert>
      </Card>
    </>}
  </Box></Box>;
}
