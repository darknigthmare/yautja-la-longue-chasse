'use client';

import { useEffect, useRef, useState } from 'react';
import {
  applyRemoteToBrowserLobbyV223, browserCampaignCoopActor, campaignCoopInvitationHashV223,
  CAMPAIGN_COOP_CHANGED_V223, readBrowserCampaignCoopLobby,
} from './systems/campaignCoopLobbyBrowser';
import {
  CoopPeerTransportV223, campaignCoopSnapshotV223, guestReadSnapshotV223, newCoopRemotePeerV223, type CoopNetMessageV223,
} from './systems/campaignCoopNetV223';
import type { CampaignCoopIdentity, CampaignCoopLobby } from './systems/campaignCoopLobby';
import { CAMPAIGN_COOP_LOBBY_KEY } from './systems/campaignCoopLobby';
import CampaignCoopExercisePanel from './CampaignCoopExercisePanel';

/**
 * V223 · Coopération entre appareils. L'hôte garde l'autorité (salon de son navigateur) ; l'invité se connecte
 * en pair-à-pair avec deux codes à échanger (offre, réponse), puis rejoint avec le code d'invitation habituel.
 */
export default function CampaignCoopNetPanelV223({ owner, hunterName }: { owner: CampaignCoopIdentity | null; hunterName: string }) {
  const [role, setRole] = useState<'idle' | 'host' | 'guest'>('idle');
  const [local, setLocal] = useState('');
  const [remote, setRemote] = useState('');
  const [invite, setInvite] = useState('');
  const [status, setStatus] = useState('');
  const [room, setRoom] = useState<CampaignCoopLobby | null>(null);
  const transport = useRef<CoopPeerTransportV223 | null>(null);
  const peer = useRef(newCoopRemotePeerV223());
  const seq = useRef(0);
  useEffect(() => () => transport.current?.close(), []);
  useEffect(() => {
    if (role !== 'host') return;
    const publish = () => {
      const current = readBrowserCampaignCoopLobby();
      if (current.unavailable) return;
      transport.current?.send(campaignCoopSnapshotV223(current.room, Math.max(1, peer.current.lastSeq)));
    };
    const changed = (event: StorageEvent) => { if (event.key === null || event.key === CAMPAIGN_COOP_LOBBY_KEY) publish(); };
    window.addEventListener(CAMPAIGN_COOP_CHANGED_V223, publish);
    window.addEventListener('storage', changed);
    return () => { window.removeEventListener(CAMPAIGN_COOP_CHANGED_V223, publish); window.removeEventListener('storage', changed); };
  }, [role]);
  type Body = CoopNetMessageV223 extends infer M ? M extends CoopNetMessageV223 ? Omit<M, 'v' | 'seq'> : never : never;
  const send = (m: Body) =>
    transport.current?.send({ v: 1, seq: ++seq.current, ...m } as CoopNetMessageV223);

  const startHost = async () => {
    const proof = await browserCampaignCoopActor();
    const current = readBrowserCampaignCoopLobby();
    if (!proof || current.unavailable || !current.room || current.room.closed || current.room.host.proof !== proof) {
      setStatus('Ouvre ton salon dans cet onglet avant de créer une connexion.'); return;
    }
    transport.current?.close(); peer.current = newCoopRemotePeerV223(); seq.current = 0;
    const t = new CoopPeerTransportV223(); transport.current = t; setRole('host');
    t.onOpen = () => setStatus('Invité connecté. Il peut demander à rejoindre avec ton code d’invitation.');
    t.onClose = () => setStatus('Connexion fermée.');
    // Chaque message utilise l'état confirmé par le précédent, même si les verrous attendent.
    let inbox = Promise.resolve();
    t.onMessage = raw => { inbox = inbox.then(async () => {
      const out = await applyRemoteToBrowserLobbyV223(peer.current, raw);
      peer.current = out.peer;
      if (out.reply) t.send(out.reply);
    }).catch(() => { setStatus('Le message n’a pas pu être enregistré.'); }); };
    setStatus('Préparation du code…'); setLocal(await t.createOffer()); setStatus('Transmets ce code à l’invité, puis colle sa réponse.');
  };
  const startGuest = async () => {
    transport.current?.close(); seq.current = 0;
    const t = new CoopPeerTransportV223(); transport.current = t; setRole('guest');
    t.onMessage = raw => { const s = guestReadSnapshotV223(raw); if (s) { setRoom(s.room); setStatus(s.reason ? 'Refus de l’hôte : ' + s.reason : 'Salon de l’hôte à jour.'); } };
    t.onOpen = async () => {
      const proof = await browserCampaignCoopActor(true);
      if (proof && owner) send({ type: 'hello', actorProof: proof, owner, hunterName });
      setStatus('Connecté à l’hôte.');
    };
    t.onClose = () => setStatus('Connexion fermée.');
    const answer = await t.acceptOffer(remote);
    if (!answer) { setStatus('Code d’offre invalide.'); return; }
    setLocal(answer); setRemote(''); setStatus('Renvoie ce code de réponse à l’hôte.');
  };
  const acceptAnswer = async () => setStatus(await transport.current?.acceptAnswer(remote) ? 'Réponse acceptée, connexion en cours…' : 'Code de réponse invalide.');
  const join = async () => {
    const h = await campaignCoopInvitationHashV223(invite);
    if (!h || !room || !owner) { setStatus('Code d’invitation ou salon manquant.'); return; }
    send({ type: 'command', command: { type: 'request', roomId: room.id, owner, invitationHash: h } });
  };
  const guestSeat = room?.guests.find(seat => seat.ownerCreatedAt === owner?.ownerCreatedAt);

  return <section data-campaign-coop-net-v223={role} aria-label="Coopération entre appareils">
    <h4>Entre appareils (pair-à-pair)</h4>
    {role === 'idle' && <div>
      <button type="button" onClick={startHost}>Héberger : créer un code de connexion</button>
      <label>Code reçu de l’hôte <textarea value={remote} onChange={e => setRemote(e.target.value)} rows={2} /></label>
      <button type="button" disabled={!owner || !remote} onClick={startGuest}>Rejoindre : produire ma réponse</button>
    </div>}
    {local && <label>Ton code à transmettre <textarea readOnly value={local} rows={3} onFocus={e => e.currentTarget.select()} /></label>}
    {role === 'host' && <div><label>Réponse de l’invité <textarea value={remote} onChange={e => setRemote(e.target.value)} rows={2} /></label>
      <button type="button" disabled={!remote} onClick={acceptAnswer}>Accepter la réponse</button></div>}
    {role === 'guest' && room && <div>
      <p>Salon de l’hôte · invités {room.guests.length} · en attente {room.pending.length}{room.closed ? ' · fermé' : ''}</p>
      <label>Code d’invitation <input value={invite} onChange={e => setInvite(e.target.value)} /></label>
      <button type="button" onClick={join}>Demander à rejoindre</button>
      <button type="button" onClick={() => send({ type: 'command', command: { type: 'leave', roomId: room.id } })}>Quitter</button>
      {guestSeat && <CampaignCoopExercisePanel room={room} proof={guestSeat.proof} disabled={false}
        players={[room.host, ...room.guests].map(seat => ({ proof: seat.proof,
          name: room.guests.find(guest => guest.proof === seat.proof)?.remoteV223?.hunterName ?? (seat.proof === room.host.proof ? 'Hôte' : 'Chasseur') }))}
        run={command => { if (command.type === 'exercise-move') send({ type: 'command', command }); }} />}
    </div>}
    {status && <p aria-live="polite">{status}</p>}
  </section>;
}
