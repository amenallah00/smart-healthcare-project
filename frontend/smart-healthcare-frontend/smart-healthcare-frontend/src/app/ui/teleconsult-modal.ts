import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { ConsultationMessage, RendezVous } from '../core/models';
import { PortalService } from '../core/portal.service';
import { ToastService } from '../core/toast.service';
import { Overlay } from './components';

interface SignalMessage {
  peerId: string;
  senderName: string;
  senderRole: string;
  type: 'join' | 'offer' | 'answer' | 'ice' | 'hangup';
  data?: any;
}

@Component({
  selector: 'app-teleconsult-modal',
  imports: [FormsModule, DatePipe, Overlay],
  template: `
    <app-overlay kind="modal" [open]="!!rdv()" (closed)="close()">
      @if (rdv(); as r) {
        <div class="tc-wrap">
          <div class="tc-head">
            <div>
              <h2>Téléconsultation · {{ r.creneau.medecin }}</h2>
              <div class="muted small">
                {{ r.creneau.specialite }} · {{ r.creneau.dateHeure | date: 'dd/MM/yyyy HH:mm' }} · Patient {{ r.patientId }}
              </div>
            </div>
            <div class="row" style="gap:.5rem; margin-right:2.2rem">
              <span class="pill" [class.ok]="sseConnected()" [class.warn]="!sseConnected()">
                {{ sseConnected() ? '● Chat en direct' : '○ Synchronisation…' }}
              </span>
              @if (!callActive()) {
                <button class="btn sm" (click)="startVisio()">📹 Démarrer la Visio</button>
              } @else {
                <span class="pill st-URGENCE">🔴 {{ formattedTimer() }}</span>
              }
            </div>
          </div>

          <div class="tc-grid mt">
            <!-- Colonne gauche : Visioconférence WebRTC -->
            <div class="visio-panel">
              <div class="visio-stage" [class.active]="callActive()">
                @if (callActive()) {
                  <video #remoteVideo class="remote-video" autoplay playsinline></video>
                  @if (!remoteConnected()) {
                    <div class="waiting-overlay">
                      <div class="pulse-ring">📹</div>
                      <b>Salle Visio #RDV-{{ r.id }} prête</b>
                      <span class="small">{{ visioStatus() }}</span>
                    </div>
                  }
                  <div class="local-pip">
                    <video #localVideo class="local-video" autoplay muted playsinline></video>
                    @if (!camOn()) {
                      <div class="pip-off">Caméra coupée</div>
                    }
                  </div>
                } @else {
                  <div class="visio-idle">
                    <div class="big-ico">🎥</div>
                    <h3>Salle de Visioconférence Sécurisée</h3>
                    <p class="small">
                      Cliquez sur <b>Démarrer la Visio</b> pour activer votre caméra et microphone
                      (ou le flux vidéo de démonstration) et communiquer en temps réel.
                    </p>
                    <button class="btn mt" (click)="startVisio()">📹 Rejoindre l'appel vidéo</button>
                  </div>
                }
              </div>

              @if (callActive()) {
                <div class="visio-controls">
                  <button class="vc-btn" [class.off]="!micOn()" (click)="toggleMic()" title="Micro">
                    {{ micOn() ? '🎤 Micro actif' : '🔇 Micro coupé' }}
                  </button>
                  <button class="vc-btn" [class.off]="!camOn()" (click)="toggleCam()" title="Caméra">
                    {{ camOn() ? '📷 Caméra active' : '🚫 Caméra coupée' }}
                  </button>
                  <button class="vc-btn" [class.on]="sharingScreen()" (click)="toggleScreenShare()" title="Partage d'écran">
                    {{ sharingScreen() ? '🛑 Arrêter partage' : '🖥️ Partager écran' }}
                  </button>
                  <button class="vc-btn end" (click)="stopVisio()" title="Raccrocher">
                    📞 Raccrocher
                  </button>
                </div>
              }
            </div>

            <!-- Colonne droite : Messagerie Temps Réel -->
            <div class="chat-panel">
              <div class="chat-box" #chatBox>
                @for (m of messages(); track m.id) {
                  <div class="chat-msg" [class.me]="m.senderRole === myRole()">
                    <div class="chat-meta">
                      <b>{{ m.senderName }}</b> · <span>{{ m.sentAt | date: 'HH:mm' }}</span>
                    </div>
                    <div class="chat-bubble">{{ m.content }}</div>
                  </div>
                } @empty {
                  <div class="empty">
                    Démarrez la discussion avec {{ myRole() === 'ROLE_DOCTOR' ? 'votre patient' : r.creneau.medecin }}.
                  </div>
                }
              </div>

              <form (ngSubmit)="sendChat()" class="row mt-s" style="gap:.5rem">
                <input
                  class="input"
                  style="flex:1; min-width:0"
                  [ngModel]="chatInput()"
                  (ngModelChange)="chatInput.set($event)"
                  name="chatInput"
                  placeholder="Écrire un message en direct…"
                  autocomplete="off" />
                <button type="submit" class="btn sm" [disabled]="!chatInput().trim() || sending()">
                  {{ sending() ? '…' : 'Envoyer' }}
                </button>
              </form>
            </div>
          </div>
        </div>
      }
    </app-overlay>
  `,
  styles: [`
    .tc-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap; }
    .tc-grid { display:grid; grid-template-columns: 1.15fr 1fr; gap:1.1rem; align-items:stretch; }
    @media (max-width: 820px) { .tc-grid { grid-template-columns: 1fr; } }

    .visio-panel { display:flex; flex-direction:column; gap:.7rem; }
    .visio-stage {
      position:relative;
      height:340px;
      border-radius:16px;
      overflow:hidden;
      background: radial-gradient(circle at 80% 20%, rgba(245,158,11,.22), transparent), #09090b;
      border:1px solid rgba(212,175,55,0.35);
      color:#fff;
      display:grid;
      place-items:center;
    }
    .remote-video { width:100%; height:100%; object-fit:cover; background:#09090b; }
    .waiting-overlay {
      position:absolute;
      inset:0;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:.4rem;
      background:rgba(9,9,11,0.55);
      pointer-events:none;
      text-align:center;
      padding:1rem;
    }
    .pulse-ring {
      width:62px; height:62px; border-radius:50%;
      background:linear-gradient(135deg,#f59e0b,#ea580c);
      display:grid; place-items:center; font-size:1.7rem;
      box-shadow:0 0 0 8px rgba(245,158,11,0.22);
      animation:pulse 1.8s infinite;
    }
    .local-pip {
      position:absolute;
      right:12px;
      bottom:12px;
      width:132px;
      height:94px;
      border-radius:12px;
      overflow:hidden;
      border:2px solid #d4af37;
      background:#18181b;
      box-shadow:0 8px 20px rgba(0,0,0,0.45);
    }
    .local-video { width:100%; height:100%; object-fit:cover; transform:scaleX(-1); }
    .pip-off {
      position:absolute; inset:0; background:#18181b; color:#fbbf24;
      display:grid; place-items:center; font-size:.72rem; font-weight:700;
    }
    .visio-idle { text-align:center; padding:1.5rem; max-width:340px; }
    .visio-idle .big-ico { font-size:2.6rem; margin-bottom:.4rem; }
    .visio-idle h3 { color:#fbbf24; margin-bottom:.4rem; }
    .visio-idle p { color:#d4d4d8; line-height:1.5; }

    .visio-controls { display:flex; gap:.5rem; flex-wrap:wrap; justify-content:center; }
    .vc-btn {
      padding:.5rem .85rem; border-radius:10px; border:1px solid var(--border);
      background:var(--surface-2); color:var(--text); font-weight:700; font-size:.8rem;
      cursor:pointer; transition:all .15s;
    }
    .vc-btn:hover { border-color:var(--gold); }
    .vc-btn.off { background:#18181b; color:#fca5a5; border-color:#e11d48; }
    .vc-btn.on { background:linear-gradient(135deg,#f59e0b,#ea580c); color:#fff; border-color:transparent; }
    .vc-btn.end { background:#e11d48; color:#fff; border-color:transparent; }

    .chat-panel { display:flex; flex-direction:column; height:390px; }
    .chat-box {
      flex:1; overflow-y:auto; padding:.9rem; background:var(--surface-2);
      border:1px solid var(--border); border-radius:14px;
      display:flex; flex-direction:column; gap:.65rem;
    }
    .chat-msg { max-width:84%; align-self:flex-start; }
    .chat-msg.me { align-self:flex-end; text-align:right; }
    .chat-meta { font-size:.72rem; color:var(--muted); margin-bottom:.15rem; }
    .chat-bubble {
      padding:.55rem .88rem; border-radius:14px; background:var(--surface);
      border:1px solid var(--border); font-size:.88rem; word-break:break-word;
    }
    .chat-msg.me .chat-bubble {
      background:linear-gradient(135deg,#f59e0b,#ea580c); color:#fff; border:0;
    }
  `],
})
export class TeleconsultModal {
  private portal = inject(PortalService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  rdv = input<RendezVous | null>(null);
  closed = output<void>();

  localVideoEl = viewChild<ElementRef<HTMLVideoElement>>('localVideo');
  remoteVideoEl = viewChild<ElementRef<HTMLVideoElement>>('remoteVideo');
  chatBoxEl = viewChild<ElementRef<HTMLDivElement>>('chatBox');

  messages = signal<ConsultationMessage[]>([]);
  chatInput = signal('');
  sending = signal(false);
  sseConnected = signal(false);

  callActive = signal(false);
  remoteConnected = signal(false);
  visioStatus = signal('Connexion au correspondant…');
  micOn = signal(true);
  camOn = signal(true);
  sharingScreen = signal(false);
  callSeconds = signal(0);

  private readonly peerId = Math.random().toString(36).slice(2, 10);
  private eventSource?: EventSource;
  private pollTimer?: ReturnType<typeof setInterval>;
  private callTimer?: ReturnType<typeof setInterval>;
  private pc?: RTCPeerConnection;
  private localStream?: MediaStream;
  private canvasAnim?: number;

  myRole(): string {
    return this.auth.currentRole() ?? 'ROLE_PATIENT';
  }

  private myName(): string {
    return this.auth.currentUser()?.fullName ?? 'Utilisateur';
  }

  formattedTimer(): string {
    const s = this.callSeconds();
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  constructor() {
    effect(() => {
      const current = this.rdv();
      this.cleanupSession();
      if (current) {
        this.connectRoom(current.id);
      }
    });

    this.destroyRef.onDestroy(() => this.cleanupSession());
  }

  close(): void {
    this.cleanupSession();
    this.closed.emit();
  }

  private connectRoom(rdvId: number): void {
    this.loadMessages(rdvId);
    const es = new EventSource(this.portal.messageStreamUrl(rdvId));
    this.eventSource = es;

    es.onopen = () => this.sseConnected.set(true);
    es.addEventListener('connected', () => this.sseConnected.set(true));
    es.onerror = () => this.sseConnected.set(false);

    es.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse((ev as MessageEvent).data) as ConsultationMessage;
        this.appendMessage(msg);
      } catch {
        // ignore invalid payload
      }
    });

    es.addEventListener('signal', (ev) => {
      try {
        const sig = JSON.parse((ev as MessageEvent).data) as SignalMessage;
        if (sig.peerId === this.peerId) return;
        void this.handleSignal(rdvId, sig);
      } catch {
        // ignore invalid payload
      }
    });

    // Polling de secours toutes les 2.5s pour garantir la reception meme derriere proxy
    this.pollTimer = setInterval(() => this.loadMessages(rdvId), 2500);
  }

  private loadMessages(rdvId: number): void {
    this.portal.messages(rdvId).subscribe({
      next: (msgs) => {
        const prevLen = this.messages().length;
        this.messages.set(msgs);
        if (msgs.length > prevLen) this.scrollToBottom();
      },
      error: () => undefined,
    });
  }

  private appendMessage(msg: ConsultationMessage): void {
    this.messages.update((list) => (list.some((x) => x.id === msg.id) ? list : [...list, msg]));
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.chatBoxEl()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 30);
  }

  sendChat(): void {
    const r = this.rdv();
    const txt = this.chatInput().trim();
    if (!r || !txt || this.sending()) return;

    this.sending.set(true);
    this.chatInput.set('');
    this.portal
      .sendMessage(r.id, {
        senderName: this.myName(),
        senderRole: this.myRole(),
        content: txt,
      })
      .subscribe({
        next: (msg) => {
          this.sending.set(false);
          this.appendMessage(msg);
        },
        error: (e: HttpErrorResponse) => {
          this.sending.set(false);
          this.chatInput.set(txt);
          this.toast.error('Envoi impossible', e.error?.detail ?? e.message);
        },
      });
  }

  // ===================== WebRTC Visioconférence =====================
  async startVisio(): Promise<void> {
    const r = this.rdv();
    if (!r || this.callActive()) return;

    this.callActive.set(true);
    this.remoteConnected.set(false);
    this.callSeconds.set(0);
    this.visioStatus.set('Activation caméra / micro…');

    try {
      this.localStream = await this.acquireMediaStream();
      this.micOn.set(true);
      this.camOn.set(true);
      setTimeout(() => {
        const lv = this.localVideoEl()?.nativeElement;
        if (lv && this.localStream) {
          lv.srcObject = this.localStream;
          void lv.play().catch(() => undefined);
        }
      }, 50);

      this.setupPeerConnection(r.id);
      this.startTimer();
      this.visioStatus.set('En attente du correspondant dans la salle…');

      this.portal.startVisioSession(r.id, r.patientId, this.myName()).subscribe({ error: () => undefined });
      this.sendSig(r.id, 'join', {});
      this.toast.success('Visio démarrée', `Salle #RDV-${r.id} prête`);
    } catch {
      this.toast.error('Erreur Visio', 'Impossible d’initialiser le flux vidéo.');
      this.stopVisio();
    }
  }

  private async acquireMediaStream(): Promise<MediaStream> {
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          const simVideo = this.createSimulatedVideoStream().getVideoTracks()[0];
          if (simVideo) audioOnly.addTrack(simVideo);
          this.toast.info('Caméra indisponible', 'Mode audio + flux vidéo de démonstration activé.');
          return audioOnly;
        } catch {
          this.toast.info('Périphériques absents', 'Flux vidéo HD de démonstration activé.');
          return this.createSimulatedVideoStream();
        }
      }
    }
    return this.createSimulatedVideoStream();
  }

  private createSimulatedVideoStream(): MediaStream {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    const name = this.myName();
    let tick = 0;

    const draw = () => {
      if (!ctx) return;
      tick += 0.05;
      const grad = ctx.createLinearGradient(0, 0, 640, 480);
      grad.addColorStop(0, '#09090b');
      grad.addColorStop(1, '#272017');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Halo or/orange
      ctx.beginPath();
      ctx.arc(320, 220, 66 + Math.sin(tick) * 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(320, 220, 48, 0, Math.PI * 2);
      ctx.fillStyle = '#ea580c';
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(name.slice(0, 2).toUpperCase(), 320, 230);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(name, 320, 315);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '14px sans-serif';
      ctx.fillText('SmartHealthcare · Caméra de démonstration', 320, 345);

      this.canvasAnim = requestAnimationFrame(draw);
    };
    draw();
    return canvas.captureStream(15);
  }

  private setupPeerConnection(rdvId: number): void {
    this.pc?.close();
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    this.pc = pc;

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendSig(rdvId, 'ice', ev.candidate.toJSON());
      }
    };

    pc.ontrack = (ev) => {
      this.remoteConnected.set(true);
      this.visioStatus.set('Correspondant connecté en direct');
      setTimeout(() => {
        const rv = this.remoteVideoEl()?.nativeElement;
        if (rv && ev.streams[0]) {
          rv.srcObject = ev.streams[0];
          void rv.play().catch(() => undefined);
        }
      }, 30);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        this.remoteConnected.set(false);
        this.visioStatus.set('Correspondant déconnecté');
      }
    };
  }

  private async handleSignal(rdvId: number, sig: SignalMessage): Promise<void> {
    if (!this.callActive()) {
      if (sig.type === 'join' || sig.type === 'offer') {
        this.toast.info('Appel vidéo entrant', `${sig.senderName} a rejoint la salle Visio.`);
      }
      return;
    }

    if (!this.pc) this.setupPeerConnection(rdvId);
    const pc = this.pc!;

    try {
      if (sig.type === 'join') {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.sendSig(rdvId, 'offer', offer);
      } else if (sig.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(sig.data));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.sendSig(rdvId, 'answer', answer);
      } else if (sig.type === 'answer') {
        if (pc.signalingState !== 'stable') {
          await pc.setRemoteDescription(new RTCSessionDescription(sig.data));
        }
      } else if (sig.type === 'ice' && sig.data) {
        await pc.addIceCandidate(new RTCIceCandidate(sig.data));
      } else if (sig.type === 'hangup') {
        this.remoteConnected.set(false);
        this.visioStatus.set(`${sig.senderName} a quitté l'appel.`);
      }
    } catch {
      // ignore transient WebRTC negotiation races
    }
  }

  private sendSig(rdvId: number, type: SignalMessage['type'], data: unknown): void {
    this.portal
      .sendSignal(rdvId, {
        peerId: this.peerId,
        senderName: this.myName(),
        senderRole: this.myRole(),
        type,
        data,
      })
      .subscribe({ error: () => undefined });
  }

  toggleMic(): void {
    const next = !this.micOn();
    this.micOn.set(next);
    this.localStream?.getAudioTracks().forEach((t) => (t.enabled = next));
  }

  toggleCam(): void {
    const next = !this.camOn();
    this.camOn.set(next);
    this.localStream?.getVideoTracks().forEach((t) => (t.enabled = next));
  }

  async toggleScreenShare(): Promise<void> {
    if (!this.callActive()) return;
    if (this.sharingScreen()) {
      const camStream = await this.acquireMediaStream();
      this.replaceVideoTrack(camStream.getVideoTracks()[0]);
      this.sharingScreen.set(false);
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      this.toast.warn('Non supporté', 'Le partage d’écran n’est pas disponible sur ce navigateur.');
      return;
    }

    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = screen.getVideoTracks()[0];
      if (!track) return;
      this.replaceVideoTrack(track);
      this.sharingScreen.set(true);
      track.onended = () => {
        void this.acquireMediaStream().then((s) => {
          this.replaceVideoTrack(s.getVideoTracks()[0]);
          this.sharingScreen.set(false);
        });
      };
    } catch {
      // user cancelled
    }
  }

  private replaceVideoTrack(newTrack?: MediaStreamTrack): void {
    if (!newTrack) return;
    const sender = this.pc?.getSenders().find((s) => s.track?.kind === 'video');
    if (sender) void sender.replaceTrack(newTrack);
    if (this.localStream) {
      this.localStream.getVideoTracks().forEach((t) => {
        t.stop();
        this.localStream?.removeTrack(t);
      });
      this.localStream.addTrack(newTrack);
      const lv = this.localVideoEl()?.nativeElement;
      if (lv) lv.srcObject = this.localStream;
    }
  }

  stopVisio(): void {
    const r = this.rdv();
    if (r && this.callActive()) {
      this.sendSig(r.id, 'hangup', {});
      this.portal.endVisioSession(r.id).subscribe({ error: () => undefined });
    }
    this.stopMediaOnly();
  }

  private startTimer(): void {
    if (this.callTimer) clearInterval(this.callTimer);
    this.callTimer = setInterval(() => this.callSeconds.update((s) => s + 1), 1000);
  }

  private stopMediaOnly(): void {
    if (this.callTimer) {
      clearInterval(this.callTimer);
      this.callTimer = undefined;
    }
    if (this.canvasAnim) {
      cancelAnimationFrame(this.canvasAnim);
      this.canvasAnim = undefined;
    }
    this.pc?.close();
    this.pc = undefined;
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = undefined;
    this.callActive.set(false);
    this.remoteConnected.set(false);
    this.sharingScreen.set(false);
  }

  private cleanupSession(): void {
    this.stopMediaOnly();
    this.eventSource?.close();
    this.eventSource = undefined;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
    this.sseConnected.set(false);
    this.messages.set([]);
  }
}
