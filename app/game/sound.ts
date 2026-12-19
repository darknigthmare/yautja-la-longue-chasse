// Explicit extension also works in the Node strip-types test runner.
import { OptionalAudioFiles } from "./audioFiles.ts";
import { GameSceneAudio } from "./systems/sceneAudio.ts";
import { YautjaVocalAudio } from "./systems/yautjaVocalAudio.ts";
import { BIOMASK_SFX_SYNTH_V1, type BiomaskSfxIdV1 } from "./biomaskPresentationV1.ts";

export type GameMusicContext = "menu" | "ship" | "galaxy" | "exploration" | "combat" | "boss" | "homeworld" | "cradle-return" | "ceremony-m006";

/** Original synth signatures for HUD variants; these are NOT film SFX recordings. */
export type GameGauntletSoundProfileV133 = "classic" | "urban" | "elder" | "bronze" | "stealth" | "scar" | "wolf" | "brutal" | "feral" | "badlands";
const GAUNTLET_SFX_SIGNATURES_V133: Readonly<Record<GameGauntletSoundProfileV133,{notes:readonly number[];gap:number;length:number;type:OscillatorType}>> = {
  classic:{notes:[330,440,550],gap:.075,length:.075,type:"triangle"},
  urban:{notes:[540,870],gap:.062,length:.052,type:"sine"},
  elder:{notes:[185,247,320],gap:.125,length:.14,type:"sine"},
  bronze:{notes:[290,360,290],gap:.07,length:.095,type:"triangle"},
  stealth:{notes:[780,520],gap:.14,length:.045,type:"sine"},
  scar:{notes:[420,520,640],gap:.085,length:.09,type:"triangle"},
  wolf:{notes:[515,610,775],gap:.052,length:.065,type:"sine"},
  brutal:{notes:[210,176,132],gap:.098,length:.11,type:"sawtooth"},
  feral:{notes:[410,300,450],gap:.105,length:.07,type:"triangle"},
  badlands:{notes:[610,820,710,930],gap:.068,length:.085,type:"sine"},
};

/**
 * Petit moteur sonore procédural pour le jeu.
 *
 * Aucun AudioContext n'est créé au chargement du module : la classe peut donc
 * être importée pendant le rendu serveur sans accéder aux API du navigateur.
 */

const OUTPUT_HEADROOM = 0.18;
const SILENCE = 0.0001;

type AudioContextFactory = new () => AudioContext;

export type GameAudioBiome =
  | "ship"
  | "jungle"
  | "ice"
  | "volcano"
  | "swamp"
  | "desert"
  | "ocean"
  | "fungal"
  | "ruins"
  | "ceremony-brazier"
  | "homeworld-city";

export type GameSfxId =
  | BiomaskSfxIdV1
  | "ui"
  | "select"
  | "jump"
  | "footstep"
  | "slash"
  | "plasma"
  | "scan"
  | "cloak-on"
  | "cloak-off"
  | "pod-arm"
  | "pod-cancel"
  | "pod-detonate"
  | "mask-on"
  | "mask-off"
  | "mask-flash"
  | "yautja-click"
  | "yautja-growl"
  | "yautja-roar"
  | "yautja-pain"
  | "yautja-breath"
  | "weapon-switch"
  | "medicomp"
  | "armor-repair"
  | "netgun"
  | "snare"
  | "enemy-alert"
  | "objective"
  | "ceremony-rack"
  | "ceremony-cohort-response"
  | "hit"
  | "trophy"
  | "field-work"
  | "field-secure"
  | "canopy-grab"
  | "canopy-release"
  | "victory"
  | "defeat"
  | "vacuum-step"
  | "vacuum-impact"
  | "vacuum-energy"
  | "vacuum-field-warning"
  | "vacuum-field-active"
  | "vacuum-field-clear";

/** Optional authored vocal takes, inventory slots rather than gameplay dispatch IDs. */
export type YautjaVocalRecordingId =
  "yautja-click-01"
  | "yautja-click-02"
  | "yautja-click-03"
  | "yautja-growl-01"
  | "yautja-growl-02"
  | "yautja-growl-03"
  | "yautja-roar-01"
  | "yautja-roar-02"
  | "yautja-roar-03"
  | "yautja-pain-01"
  | "yautja-pain-02"
  | "yautja-pain-03"
  | "yautja-breath-01"
  | "yautja-breath-02"
  | "yautja-breath-03";

/** Captured project voices played by a remote trap speaker, never local vocal dispatch. */
export type MimicryRecordingIdV275 =
  "mimicry-congo-releve"
  | "mimicry-congo-pirogue"
  | "mimicry-congo-guetteur";

export interface GameAudioOptions { manifestUrl?: string }

export interface GameAudioMix {
  master: number;
  music: number;
  effects: number;
  muted: boolean;
}

export interface AmbienceOptions {
  fadeSeconds?: number;
}

type ToneOptions = {
  at?: number;
  duration?: number;
  endFrequency?: number;
  gain?: number;
  type?: OscillatorType;
  filterFrequency?: number;
};

type NoiseOptions = {
  at?: number;
  duration?: number;
  gain?: number;
  filterFrequency?: number;
  filterType?: BiquadFilterType;
  endFilterFrequency?: number;
};

type CloakVoice = {
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
};

type AmbienceVoice = {
  biome: GameAudioBiome;
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
};

interface SafariAudioWindow extends Window {
  webkitAudioContext?: AudioContextFactory;
}

export class GameAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private effects: GainNode | null = null;
  private muted = false;
  private masterVolume = 1;
  private musicVolume = 0.65;
  private effectsVolume = 1;
  private disposed = false;
  private paused = false;
  private unlocked = false;
  private transportTransition: Promise<void> = Promise.resolve();
  private cloakVoice: CloakVoice | null = null;
  private ambienceVoice: AmbienceVoice | null = null;
  private ambienceRequest = 0;
  private requestedAmbience: GameAudioBiome | null = null;
  private musicRequest = 0;
  private requestedMusic: GameMusicContext | null = null;
  private ceremonyMusicFinished = false;
  private cradleReturnMusicFinished = false;
  private cloakFileActive = false;
  private fileAudio: OptionalAudioFiles;
  private readonly sceneVoices = new Set<GameSceneAudio>();
  private fallbackVocalChannel: YautjaVocalAudio | null = null;

  constructor(options: GameAudioOptions = {}) {
    this.fileAudio = new OptionalAudioFiles(() => this.context && this.effects && this.music ? { context: this.context, effects: this.effects, music: this.music } : null, options.manifestUrl);
  }

  /** A scene owns only its voices; effects remains the default. Synthesized
   * score layers can share the existing music/master mix without a second context. */
  createSceneAudio(options: {bus?: "effects" | "music"} = {}): GameSceneAudio {
    const bus = options.bus === "music" ? "music" : "effects";
    const voice = new GameSceneAudio({
      graph: () => {
        const output = this[bus];
        return this.readyTime() === null || !this.context || !output ? null : { context: this.context, effects: output };
      },
      unlock: () => this.unlock(),
      sample: id => this.fileAudio.getRecordedSfx(id),
      released: () => this.sceneVoices.delete(voice),
    });
    if (this.disposed) voice.dispose();
    else this.sceneVoices.add(voice);
    return voice;
  }

  /** Dedicated owned voice, with receipts driven by the existing AudioContext clock. */
  createYautjaVocalChannel(): YautjaVocalAudio {
    const voice = new YautjaVocalAudio({
      sampleHash: id => this.fileAudio.recordedSfxHash(id),
      graph: () => this.readyTime() === null || !this.context || !this.effects ? null : { context: this.context, effects: this.effects },
      unlock: () => this.unlock(),
      sample: id => this.fileAudio.getRecordedSfx(id),
      released: () => this.sceneVoices.delete(voice),
    });
    if (this.disposed) voice.dispose(); else this.sceneVoices.add(voice);
    return voice;
  }

  /**
   * À appeler depuis une interaction utilisateur pour satisfaire les règles
   * d'autoplay des navigateurs. La méthode est idempotente et sûre côté SSR.
   */
  async unlock(): Promise<void> {
    if (this.disposed || this.paused || typeof window === "undefined") {
      return;
    }
    // Scene effects may request ambience before the first click. They cannot
    // create audio or defeat the browser's gesture requirement.
    if (!this.unlocked && typeof navigator !== "undefined" && navigator.userActivation?.hasBeenActive === false) return;

    if (!this.context) {
      const BrowserAudioContext =
        window.AudioContext ??
        (window as SafariAudioWindow).webkitAudioContext;

      if (!BrowserAudioContext) {
        return;
      }

      try {
        const context = new BrowserAudioContext();
        const master = context.createGain();
        const music = context.createGain();
        const effects = context.createGain();
        const limiter = context.createDynamicsCompressor();

        // Le limiteur garde les superpositions discrètes et sans saturation.
        master.gain.value = this.targetMasterGain();
        music.gain.value = this.musicVolume;
        effects.gain.value = this.effectsVolume;
        limiter.threshold.value = -16;
        limiter.knee.value = 12;
        limiter.ratio.value = 8;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.14;
        music.connect(master);
        effects.connect(master);
        master.connect(limiter);
        limiter.connect(context.destination);

        this.context = context;
        this.master = master;
        this.music = music;
        this.effects = effects;
      } catch {
        return;
      }
    }

    try {
      await this.transportTransition;
      if (this.paused || this.disposed || !this.context) return;
      if (this.context.state === "suspended") {
        await this.context.resume();
      }

      // Une impulsion muette amorce notamment Web Audio sur Safari/iOS.
      const primer = this.context.createBufferSource();
      primer.buffer = this.context.createBuffer(1, 1, this.context.sampleRate);
      primer.connect(this.master!);
      primer.start();
      if (this.context.state === "running" && !this.paused && !this.disposed) {
        const firstUnlock = !this.unlocked;
        this.unlocked = true;
        this.fileAudio.setPaused(false);
        this.fileAudio.unlock();
        if (firstUnlock) queueMicrotask(() => {
          if (this.paused || this.disposed) return;
          if (this.requestedAmbience && this.activeAmbience !== this.requestedAmbience) void this.startAmbience(this.requestedAmbience);
          if (this.requestedMusic) void this.setMusicContext(this.requestedMusic);
        });
      }
    } catch {
      // Un refus d'autoplay ne doit jamais interrompre la partie.
    }
  }

  /** Active ou coupe le bus principal sans recréer le contexte audio. */
  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMix();
  }

  /** Temporary scene/visibility pause, independent from saved volume preferences. */
  setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) return;
    this.paused = paused;
    if (paused) for (const voice of this.sceneVoices) voice.stop();
    this.fileAudio.setPaused(true);
    this.applyMix();
    const context = this.context;
    if (!context || !this.unlocked) return;
    // Serialise the browser's async transport operations. A fast close/open
    // must not leave an obsolete suspend finishing after the latest resume.
    this.transportTransition = this.transportTransition.then(async () => {
      if (this.disposed || this.context !== context) return;
      if (this.paused) { if (context.state === "running") await context.suspend(); return; }
      if (context.state === "suspended") await context.resume();
      if (this.paused || this.disposed || context.state !== "running") return;
      this.fileAudio.setPaused(false); this.fileAudio.unlock();
      if (this.requestedAmbience && this.activeAmbience !== this.requestedAmbience) void this.startAmbience(this.requestedAmbience);
      if (this.requestedMusic) void this.setMusicContext(this.requestedMusic);
    }).catch(() => undefined);
  }

  /** Niveau général normalisé entre 0 et 1. */
  setMasterGain(gain: number): void {
    this.masterVolume = this.normalizedGain(gain);
    this.applyMix();
  }

  setMasterVolume(volume: number): void {
    this.setMasterGain(volume);
  }

  /** Niveau du bus d'ambiance normalisé entre 0 et 1. */
  setMusicGain(gain: number): void {
    this.musicVolume = this.normalizedGain(gain);
    this.applyMix();
  }

  setMusicVolume(volume: number): void {
    this.setMusicGain(volume);
  }

  /** Niveau des sons courts et des boucles de gameplay. */
  setEffectsGain(gain: number): void {
    this.effectsVolume = this.normalizedGain(gain);
    this.applyMix();
  }

  setEffectsVolume(volume: number): void {
    this.setEffectsGain(volume);
  }

  setMix(mix: Partial<GameAudioMix>): void {
    if (mix.master !== undefined) {
      this.masterVolume = this.normalizedGain(mix.master);
    }
    if (mix.music !== undefined) {
      this.musicVolume = this.normalizedGain(mix.music);
    }
    if (mix.effects !== undefined) {
      this.effectsVolume = this.normalizedGain(mix.effects);
    }
    if (mix.muted !== undefined) {
      this.muted = mix.muted;
    }
    this.applyMix();
  }

  getMix(): GameAudioMix {
    return {
      master: this.masterVolume,
      music: this.musicVolume,
      effects: this.effectsVolume,
      muted: this.muted,
    };
  }

  get activeAmbience(): GameAudioBiome | null {
    return (this.fileAudio.activeLoop("ambience") as GameAudioBiome | null) ?? this.ambienceVoice?.biome ?? null;
  }

  /**
   * Démarre ou remplace l'ambiance procédurale d'un lieu. Rappeler le biome
   * actif est idempotent et ne crée aucune voix supplémentaire.
   */
  async startAmbience(
    biome: GameAudioBiome,
    options: AmbienceOptions = {},
  ): Promise<void> {
    if (this.disposed) return;
    if (this.requestedAmbience === "ceremony-brazier" && biome !== "ceremony-brazier") this.stopAmbience(0);
    // Navigation or stop may happen while autoplay unlock is still pending.
    // Only the latest requested location may install a persistent voice.
    const request = ++this.ambienceRequest;
    this.requestedAmbience = biome;
    if (this.activeAmbience === biome) return;
    await this.unlock();
    if (this.disposed || request !== this.ambienceRequest) return;
    const now = this.readyTime();
    if (now === null) return;
    const fadeSeconds = Math.max(0, options.fadeSeconds ?? 0.7);
    void this.fileAudio.startLoop("ambience", biome, fadeSeconds, () => {
      if (this.requestedAmbience !== biome || !this.context) return;
      const previous = this.ambienceVoice; this.ambienceVoice = null;
      if (previous) this.stopAmbienceVoice(previous, this.context.currentTime, fadeSeconds);
    }, () => {
      const at = this.readyTime();
      if (this.requestedAmbience === biome && !this.ambienceVoice && at !== null) this.ambienceVoice = this.createAmbienceVoice(biome, at, fadeSeconds);
    });
    const previous = this.ambienceVoice;
    const next = this.createAmbienceVoice(biome, now, fadeSeconds);
    if (!next) return;
    this.ambienceVoice = next;
    if (previous) {
      this.stopAmbienceVoice(previous, now, fadeSeconds);
    }
  }

  stopAmbience(fadeSeconds = 0.45): void {
    if (this.requestedAmbience === "ceremony-brazier") fadeSeconds = 0;
    this.ambienceRequest += 1;
    this.requestedAmbience = null;
    this.fileAudio.stopLoop("ambience", fadeSeconds);
    const voice = this.ambienceVoice;
    const context = this.context;
    if (!voice || !context) return;
    this.ambienceVoice = null;
    this.stopAmbienceVoice(
      voice,
      context.currentTime,
      Math.max(0, fadeSeconds),
    );
  }


  /** Music is an optional streaming layer independent from the location ambience. */
  async setMusicContext(context: GameMusicContext | null, options: AmbienceOptions = {}): Promise<void> {
    if (this.disposed) return;
    const request = ++this.musicRequest;
    const fade = Math.max(0, options.fadeSeconds ?? .6);
    if (context === null) { this.stopMusic(fade); return; }
    if (context !== this.requestedMusic) {
      this.fileAudio.stopLoop("music", this.requestedMusic === "ceremony-m006" ? 0 : fade);
      if (context === "ceremony-m006") this.ceremonyMusicFinished = false;
    }
    this.requestedMusic = context;
    await this.unlock();
    if (this.disposed || request !== this.musicRequest || context !== this.requestedMusic || this.readyTime() === null) return;
    if (context === "cradle-return" && !this.cradleReturnMusicFinished) {
      const continueOnShip = () => {
        if (this.disposed || this.requestedMusic !== "cradle-return" || this.cradleReturnMusicFinished) return;
        this.cradleReturnMusicFinished = true;
        void this.setMusicContext("cradle-return", { fadeSeconds: fade });
      };
      void this.fileAudio.startLoop("music", context, fade, undefined, continueOnShip, continueOnShip);
      return;
    }
    if (context === "ceremony-m006") {
      if (this.ceremonyMusicFinished) return;
      const finishCeremony = () => {
        if (this.requestedMusic === "ceremony-m006") this.ceremonyMusicFinished = true;
      };
      void this.fileAudio.startLoop("music", context, fade, undefined, undefined, finishCeremony);
      return;
    }
    void this.fileAudio.startLoop("music", context === "cradle-return" ? "ship" : context, fade);
  }

  resetCradleReturnMusic(): void { this.cradleReturnMusicFinished = false; }

  stopMusic(fadeSeconds = .4): void {
    if (this.requestedMusic === "ceremony-m006") fadeSeconds = 0;
    this.musicRequest++; this.requestedMusic = null;
    this.fileAudio.stopLoop("music", fadeSeconds);
  }

  preloadSfx(ids?: readonly (GameSfxId | YautjaVocalRecordingId | MimicryRecordingIdV275)[]): Promise<void> {
    return this.fileAudio.preloadSfx(ids);
  }

  getAudioDiagnostics() {
    return this.fileAudio.diagnostics(this.paused || this.muted || this.masterVolume === 0).map(entry => ({ ...entry, state: (entry.category === "sfx" ? this.effectsVolume : this.musicVolume) === 0 ? "disabled" as const : entry.state }));
  }

  // -------------------------------------------------------------------------
  // Sons courts d'interface et de déplacement
  // -------------------------------------------------------------------------

  ui(): void {
    if (this.fileAudio.playSfx("ui")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.tone(620, {
      at: now,
      duration: 0.045,
      endFrequency: 780,
      gain: 0.11,
      type: "sine",
    });
  }

  select(): void {
    if (this.fileAudio.playSfx("select")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.tone(330, {
      at: now,
      duration: 0.07,
      endFrequency: 430,
      gain: 0.12,
      type: "triangle",
    });
    this.tone(660, {
      at: now + 0.055,
      duration: 0.09,
      endFrequency: 820,
      gain: 0.1,
      type: "sine",
    });
  }

  jump(): void {
    if (this.fileAudio.playSfx("jump")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: 0.16,
      gain: 0.13,
      filterType: "bandpass",
      filterFrequency: 420,
      endFilterFrequency: 1_500,
    });
    this.tone(115, {
      at: now,
      duration: 0.17,
      endFrequency: 310,
      gain: 0.14,
      type: "triangle",
      filterFrequency: 1_200,
    });
  }

  /**
   * Point d'entrée réutilisable pour les événements de gameplay pilotés par
   * des données. Les méthodes historiques restent disponibles individuellement.
   */
  playSfx(id: GameSfxId): void {
    switch (id) {
      case "ui":
        this.ui();
        break;
      case "select":
        this.select();
        break;
      case "jump":
        this.jump();
        break;
      case "footstep":
        this.footstep();
        break;
      case "slash":
        this.slash();
        break;
      case "plasma":
        this.plasma();
        break;
      case "scan":
        this.scan();
        break;
      case "cloak-on":
        this.cloak(true);
        break;
      case "cloak-off":
        this.cloak(false);
        break;
      case "pod-arm":
      case "pod-cancel":
      case "pod-detonate":
        this.podSignal(id);
        break;
      case "mask-on":
        this.mask(true);
        break;
      case "mask-off":
        this.mask(false);
        break;
      case "mask-unlatch":
      case "mask-air-release":
      case "mask-seat":
      case "mask-connect":
      case "mask-boot":
      case "mask-handle":
      case "mask-ground":
      case "mask-damage":
      case "mask-failure":
        this.biomaskLifecycleV1(id);
        break;
      case "mask-flash":
      case "yautja-click":
      case "yautja-growl":
      case "yautja-roar":
      case "yautja-pain":
      case "yautja-breath":
        this.yautjaCueV267(id);
        break;
      case "weapon-switch":
        this.weaponSwitch();
        break;
      case "medicomp":
        this.medicomp();
        break;
      case "armor-repair":
        this.armorRepair();
        break;
      case "netgun":
        this.netgun();
        break;
      case "snare":
        this.snare();
        break;
      case "enemy-alert":
        this.enemyAlert();
        break;
      case "objective":
        this.objective();
        break;
      case "ceremony-rack":
        this.ceremonyRack();
        break;
      case "ceremony-cohort-response":
        this.ceremonyCohortResponse();
        break;
      case "hit":
        this.hit();
        break;
      case "trophy":
        this.trophy();
        break;
      case "field-work":
      case "field-secure":
      case "canopy-grab":
      case "canopy-release":
        this.fieldAction(id);
        break;
      case "vacuum-step":
      case "vacuum-impact":
      case "vacuum-energy":
        this.vacuumSuitCue(id);
        break;
      case "vacuum-field-warning":
      case "vacuum-field-active":
      case "vacuum-field-clear":
        this.vacuumFieldCue(id);
        break;
      case "victory":
        this.victory();
        break;
      case "defeat":
        this.defeat();
        break;
    }
  }

  private vacuumFieldCue(id: "vacuum-field-warning" | "vacuum-field-active" | "vacuum-field-clear"): void {
    if (this.fileAudio.playSfx(id)) return;
    const now = this.readyTime();
    if (now === null) return;
    const notes = id === "vacuum-field-warning" ? [385, 510] : id === "vacuum-field-clear" ? [340, 255] : [145, 92];
    notes.forEach((frequency, index) => this.tone(frequency, {
      at: now + index * 0.1, duration: 0.12, gain: 0.043, type: "sine", filterFrequency: 650,
    }));
    if (id === "vacuum-field-active") this.noise({ at: now, duration: 0.23, gain: 0.042,
      filterType: "lowpass", filterFrequency: 205, endFilterFrequency: 105 });
  }

  /** Contact transmitted through the suit and signals generated inside its display. */
  private vacuumSuitCue(id: "vacuum-step" | "vacuum-impact" | "vacuum-energy"): void {
    if (this.fileAudio.playSfx(id)) return;
    const now = this.readyTime();
    if (now === null) return;
    if (id === "vacuum-energy") {
      this.tone(340, { at: now, duration: 0.16, endFrequency: 175, gain: 0.035,
        type: "sine", filterFrequency: 560 });
      return;
    }
    const impact = id === "vacuum-impact";
    this.noise({ at: now, duration: impact ? 0.19 : 0.085, gain: impact ? 0.075 : 0.035,
      filterType: "lowpass", filterFrequency: impact ? 310 : 240, endFilterFrequency: 90 });
  }

  /** Remote pod events use the existing effects bus and pause/dispose lifecycle.
   * The detonation is original synthesis, not a sampled film explosion. */
  podSignal(id: "pod-arm" | "pod-cancel" | "pod-detonate"): void {
    if (this.fileAudio.playSfx(id)) return;
    const now = this.readyTime();
    if (now === null) return;
    if (id === "pod-detonate") {
      this.tone(78, { at: now, endFrequency: 28, duration: .75, gain: .17, type: "sine" });
      this.tone(190, { at: now, endFrequency: 52, duration: .17, gain: .075, type: "triangle", filterFrequency: 620 });
      this.noise({ at: now, duration: 1.15, gain: .16, filterType: "lowpass", filterFrequency: 1_100, endFilterFrequency: 90 });
      this.noise({ at: now + .08, duration: .45, gain: .035, filterType: "bandpass", filterFrequency: 1_900, endFilterFrequency: 380 });
      return;
    }
    const notes = id === "pod-arm" ? [330, 495, 660] : [440, 220];
    notes.forEach((frequency, index) => this.tone(frequency, {
      at: now + index * .115, duration: .085, endFrequency: frequency * (id === "pod-arm" ? 1.05 : .8),
      gain: .045, type: "triangle", filterFrequency: 1_600,
    }));
  }

  footstep(intensity = 1): void {
    if (this.fileAudio.playSfx("footstep", intensity)) return;
    const now = this.readyTime();
    if (now === null) return;
    const weight = Math.max(0.25, Math.min(1.5, intensity));

    this.noise({
      at: now,
      duration: 0.065,
      gain: 0.075 * weight,
      filterType: "lowpass",
      filterFrequency: 310,
      endFilterFrequency: 90,
    });
    this.tone(72, {
      at: now,
      duration: 0.075,
      endFrequency: 44,
      gain: 0.055 * weight,
      type: "sine",
      filterFrequency: 280,
    });
  }

  weaponSwitch(): void {
    if (this.fileAudio.playSfx("weapon-switch")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: 0.055,
      gain: 0.09,
      filterType: "bandpass",
      filterFrequency: 1_900,
      endFilterFrequency: 650,
    });
    this.tone(210, {
      at: now + 0.025,
      duration: 0.065,
      endFrequency: 340,
      gain: 0.075,
      type: "square",
      filterFrequency: 1_100,
    });
  }

  mask(on: boolean): void {
    if (this.fileAudio.playSfx(on ? "mask-on" : "mask-off")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: on ? 0.19 : 0.12,
      gain: 0.075,
      filterType: "bandpass",
      filterFrequency: on ? 760 : 1_400,
      endFilterFrequency: on ? 2_100 : 430,
    });
    this.tone(on ? 235 : 510, {
      at: now + 0.02,
      duration: 0.16,
      endFrequency: on ? 720 : 150,
      gain: 0.065,
      type: "triangle",
      filterFrequency: 1_700,
    });
  }

  /** Existing mixer/cleanup owns these original synthesis cues; no film sample is implied. */
  private biomaskLifecycleV1(id: BiomaskSfxIdV1): void {
    if (this.fileAudio.playSfx(id)) return;
    const now = this.readyTime();
    if (now === null) return;
    for (const layer of BIOMASK_SFX_SYNTH_V1[id]) {
      if (layer.kind === "tone") {
        this.tone(layer.frequency, { ...layer, at: now + layer.delay });
      } else {
        this.noise({ ...layer, at: now + layer.delay });
      }
    }
  }

  /** Explicit fallback for legacy callers; scene integrations own their dedicated channel. */
  private yautjaCueV267(id: "mask-flash" | "yautja-click" | "yautja-growl" | "yautja-roar" | "yautja-pain" | "yautja-breath"): void {
    if (id !== "mask-flash") {
      this.fallbackVocalChannel ??= this.createYautjaVocalChannel();
      this.fallbackVocalChannel.cue(id.slice(7) as "click" | "growl" | "roar" | "pain" | "breath");
      return;
    }
    if (this.fileAudio.playSfx(id)) return;
    const at = this.readyTime(); if (at === null) return;
    this.tone(560, {at, duration:.095, endFrequency:1190, gain:.045, type:"sine", filterFrequency:2200});
    this.noise({at:at+.015, duration:.095, gain:.019, filterType:"bandpass", filterFrequency:2000});
  }

  medicomp(): void {
    if (this.fileAudio.playSfx("medicomp")) return;
    const now = this.readyTime();
    if (now === null) return;

    [0, 0.13, 0.26].forEach((offset, index) => {
      this.tone(410 + index * 145, {
        at: now + offset,
        duration: 0.1,
        endFrequency: 520 + index * 160,
        gain: 0.065,
        type: "sine",
        filterFrequency: 2_200,
      });
    });
  }

  armorRepair(): void {
    if (this.fileAudio.playSfx("armor-repair")) return;
    const now = this.readyTime();
    if (now === null) return;

    // Follow the Medicomp before the cleaner closes and vents.
    const at = now + .36;
    this.tone(245, { at, duration: .09, gain: .06, type: "triangle" });
    this.noise({ at: at + .08, duration: .53, gain: .065, filterType: "bandpass", filterFrequency: 1_140, endFilterFrequency: 360 });
    this.tone(115, { at: at + .09, duration: .48, endFrequency: 79, gain: .027, type: "sine" });
    this.tone(283, { at: at + .61, duration: .065, gain: .045, type: "triangle" });
  }

  netgun(): void {
    if (this.fileAudio.playSfx("netgun")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: 0.22,
      gain: 0.16,
      filterType: "highpass",
      filterFrequency: 780,
      endFilterFrequency: 3_700,
    });
    this.tone(185, {
      at: now,
      duration: 0.16,
      endFrequency: 520,
      gain: 0.11,
      type: "sawtooth",
      filterFrequency: 1_900,
    });
  }

  snare(): void {
    if (this.fileAudio.playSfx("snare")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: 0.18,
      gain: 0.13,
      filterType: "bandpass",
      filterFrequency: 2_800,
      endFilterFrequency: 540,
    });
    this.tone(104, {
      at: now + 0.025,
      duration: 0.22,
      endFrequency: 62,
      gain: 0.1,
      type: "triangle",
      filterFrequency: 520,
    });
  }

  enemyAlert(): void {
    if (this.fileAudio.playSfx("enemy-alert")) return;
    const now = this.readyTime();
    if (now === null) return;

    [0, 0.16].forEach((offset) => {
      this.tone(690, {
        at: now + offset,
        duration: 0.105,
        endFrequency: 460,
        gain: 0.075,
        type: "square",
        filterFrequency: 1_650,
      });
    });
  }

  private ceremonyRack(): void {
    if (this.fileAudio.playSfx("ceremony-rack")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.tone(86, { at: now, endFrequency: 52, duration: .16, gain: .075, type: "sine" });
    this.noise({ at: now + .08, duration: .45, gain: .045,
      filterType: "lowpass", filterFrequency: 460, endFilterFrequency: 120 });
    this.tone(70, { at: now + .50, endFrequency: 49, duration: .14, gain: .04, type: "triangle" });
  }

  private ceremonyCohortResponse(): void {
    if (this.fileAudio.playSfx("ceremony-cohort-response")) return;
    const now = this.readyTime();
    if (now === null) return;

    [93, 111, 81].forEach((frequency, index) => {
      this.tone(frequency, {
        at: now + [0, .125, .425][index], endFrequency: frequency * .75,
        duration: .48, gain: .038, type: "triangle", filterFrequency: 750,
      });
    });
  }

  objective(): void {
    if (this.fileAudio.playSfx("objective")) return;
    const now = this.readyTime();
    if (now === null) return;

    [392, 523.25, 659.25].forEach((frequency, index) => {
      this.tone(frequency, {
        at: now + index * 0.085,
        duration: 0.16,
        endFrequency: frequency * 1.04,
        gain: 0.065,
        type: "sine",
        filterFrequency: 2_300,
      });
    });
  }

  // -------------------------------------------------------------------------
  // Armes et capacités Yautja
  // -------------------------------------------------------------------------

  slash(): void {
    if (this.fileAudio.playSfx("slash")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: 0.13,
      gain: 0.22,
      filterType: "bandpass",
      filterFrequency: 3_400,
      endFilterFrequency: 720,
    });
    this.tone(1_250, {
      at: now,
      duration: 0.1,
      endFrequency: 160,
      gain: 0.1,
      type: "sawtooth",
      filterFrequency: 2_800,
    });
  }

  plasma(): void {
    if (this.fileAudio.playSfx("plasma")) return;
    const now = this.readyTime();
    if (now === null) return;

    // Deux balayages désaccordés donnent un tir énergétique non terrestre.
    this.tone(540, {
      at: now,
      duration: 0.2,
      endFrequency: 72,
      gain: 0.19,
      type: "sawtooth",
      filterFrequency: 1_900,
    });
    this.tone(780, {
      at: now + 0.012,
      duration: 0.16,
      endFrequency: 105,
      gain: 0.1,
      type: "square",
      filterFrequency: 2_400,
    });
    this.noise({
      at: now + 0.015,
      duration: 0.18,
      gain: 0.16,
      filterType: "lowpass",
      filterFrequency: 2_200,
      endFilterFrequency: 180,
    });
  }

  /** Small non-canon identity jingle routed through existing SFX volume and mute.
   * No new AudioContext, no copyrighted movie sample, and never a combat action. */
  playGauntletSignalV133(profile: GameGauntletSoundProfileV133): void {
    const signature = GAUNTLET_SFX_SIGNATURES_V133[profile];
    const now = this.readyTime();
    if (!signature || now === null) return;
    signature.notes.forEach((frequency,index) => {
      this.tone(frequency, {
        at:now + index*signature.gap,
        duration:signature.length,
        endFrequency:frequency*1.11,
        gain:.061,
        type:signature.type,
        filterFrequency:1_900 + (index*250),
      });
    });
  }

  scan(): void {
    if (this.fileAudio.playSfx("scan")) return;
    const now = this.readyTime();
    if (now === null) return;

    // Trois impulsions évoquent le motif de visée sans reprendre un son connu.
    [0, 0.095, 0.19].forEach((offset, index) => {
      this.tone(520 + index * 115, {
        at: now + offset,
        duration: 0.075,
        endFrequency: 760 + index * 130,
        gain: 0.085,
        type: "sine",
        filterFrequency: 2_800,
      });
    });
  }

  cloak(on: boolean): void {
    if (on && this.cloakFileActive) return;
    if (!on) { this.cloakFileActive = false; if (this.context) this.stopCloak(this.context.currentTime); }
    if (this.fileAudio.playSfx(on ? "cloak-on" : "cloak-off")) {
      this.cloakFileActive = on;
      if (on && this.context) this.stopCloak(this.context.currentTime);
      return;
    }
    const now = this.readyTime();
    if (now === null) return;

    if (!on) {
      this.stopCloak(now);
      this.tone(470, {
        at: now,
        duration: 0.13,
        endFrequency: 95,
        gain: 0.09,
        type: "triangle",
        filterFrequency: 1_200,
      });
      return;
    }

    if (this.cloakVoice) {
      return;
    }

    const context = this.context!;
    const bus = context.createGain();
    const shimmer = context.createBiquadFilter();
    const lowOscillator = context.createOscillator();
    const highOscillator = context.createOscillator();
    const noise = context.createBufferSource();

    bus.gain.setValueAtTime(SILENCE, now);
    bus.gain.exponentialRampToValueAtTime(0.055, now + 0.12);
    shimmer.type = "bandpass";
    shimmer.frequency.value = 1_050;
    shimmer.Q.value = 0.75;

    lowOscillator.type = "triangle";
    lowOscillator.frequency.value = 47;
    highOscillator.type = "sine";
    highOscillator.frequency.value = 53;
    noise.buffer = this.makeNoiseBuffer(0.45);
    noise.loop = true;

    lowOscillator.connect(shimmer);
    highOscillator.connect(shimmer);
    noise.connect(shimmer);
    shimmer.connect(bus);
    bus.connect(this.effects!);

    lowOscillator.start(now);
    highOscillator.start(now);
    noise.start(now);

    this.cloakVoice = {
      gain: bus,
      sources: [lowOscillator, highOscillator, noise],
    };

    // Une montée aiguë marque l'activation avant le bourdonnement discret.
    this.tone(85, {
      at: now,
      duration: 0.19,
      endFrequency: 920,
      gain: 0.08,
      type: "sine",
      filterFrequency: 1_800,
    });
  }

  hit(): void {
    if (this.fileAudio.playSfx("hit")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: 0.12,
      gain: 0.2,
      filterType: "lowpass",
      filterFrequency: 440,
      endFilterFrequency: 95,
    });
    this.tone(82, {
      at: now,
      duration: 0.16,
      endFrequency: 38,
      gain: 0.2,
      type: "sine",
      filterFrequency: 520,
    });
  }

  // -------------------------------------------------------------------------
  // Rituels et fins de mission
  // -------------------------------------------------------------------------

  /** Original short material cues, through the same effects mix and transport.
   * These are synthesis, not sampled franchise recordings or extra voices that
   * can continue working while the game is paused. */
  fieldAction(id: "field-work" | "field-secure" | "canopy-grab" | "canopy-release"): void {
    if (this.fileAudio.playSfx(id)) return;
    const now = this.readyTime();
    if (now === null) return;
    if (id === "field-work") {
      this.noise({ at: now, duration: .105, gain: .035, filterType: "bandpass", filterFrequency: 1_500, endFilterFrequency: 650 });
      this.tone(280, { at: now, duration: .055, endFrequency: 190, gain: .012, type: "triangle", filterFrequency: 1_000 });
    } else if (id === "field-secure") {
      this.noise({ at: now, duration: .075, gain: .03, filterType: "lowpass", filterFrequency: 700, endFilterFrequency: 180 });
      this.tone(350, { at: now + .025, duration: .12, endFrequency: 520, gain: .025, type: "sine" });
    } else if (id === "canopy-grab") {
      this.noise({ at: now, duration: .11, gain: .04, filterType: "lowpass", filterFrequency: 850, endFilterFrequency: 250 });
      this.tone(105, { at: now, duration: .075, endFrequency: 74, gain: .02, type: "triangle" });
    } else {
      this.noise({ at: now, duration: .12, gain: .025, filterType: "bandpass", filterFrequency: 600, endFilterFrequency: 1_400 });
      this.tone(160, { at: now, duration: .065, endFrequency: 250, gain: .012, type: "sine" });
    }
  }

  /** Original material cues for the Temple's moving stone mechanisms. */
  templeMechanismM017(cue: "warning" | "moving" | "latched"): void {
    const now = this.readyTime();
    if (now === null) return;
    if (cue === "warning") {
      this.tone(396, { at: now, duration: .24, endFrequency: 358, gain: .046, type: "sine" });
      this.tone(517, { at: now + .12, duration: .18, endFrequency: 478, gain: .027, type: "triangle" });
    } else if (cue === "moving") {
      this.noise({ at: now, duration: .54, gain: .095, filterType: "bandpass", filterFrequency: 683, endFilterFrequency: 235 });
      this.tone(128, { at: now, duration: .42, endFrequency: 62, gain: .031, type: "triangle", filterFrequency: 410 });
    } else {
      this.noise({ at: now, duration: .13, gain: .095, filterType: "lowpass", filterFrequency: 311, endFilterFrequency: 128 });
      this.tone(98, { at: now, duration: .16, endFrequency: 49, gain: .059, type: "sine" });
    }
  }

  /** Resonant local delivery cue through the shared sound-effects mix. */
  townDeliveryBellO6(): void {
    const now = this.readyTime();
    if (now === null) return;
    this.noise({ at: now, duration: .075, gain: .027, filterType: "bandpass", filterFrequency: 1_150 });
    this.tone(312, { at: now, duration: .72, gain: .05, type: "sine" });
    this.tone(703, { at: now, duration: .42, gain: .023, type: "sine" });
    this.tone(1_014, { at: now + .011, duration: .25, gain: .012, type: "sine" });
  }

  /** Local clue: two stone transients or one longer scrape on dry bark. */
  littleTrailCueO6(cue: "pebble" | "rub"): void {
    const now = this.readyTime();
    if (now === null) return;
    if (cue === "pebble") {
      this.noise({ at: now, duration: .037, gain: .06, filterType: "bandpass", filterFrequency: 2_450 });
      this.tone(780, { at: now, duration: .08, gain: .025, type: "triangle" });
      this.noise({ at: now + .115, duration: .048, gain: .041, filterType: "bandpass", filterFrequency: 1_860 });
      return;
    }
    this.noise({ at: now, duration: .3, gain: .094, filterType: "bandpass", filterFrequency: 780 });
    this.noise({ at: now + .12, duration: .25, gain: .054, filterType: "lowpass", filterFrequency: 420 });
  }

  trophy(): void {
    if (this.fileAudio.playSfx("trophy")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.drum(now, 95, 0.18);
    this.drum(now + 0.18, 82, 0.16);
    this.tone(410, {
      at: now + 0.12,
      duration: 0.46,
      endFrequency: 615,
      gain: 0.09,
      type: "triangle",
      filterFrequency: 1_500,
    });
  }

  victory(): void {
    if (this.fileAudio.playSfx("victory")) return;
    const now = this.readyTime();
    if (now === null) return;

    // Battements tribaux sobres, suivis d'un accord alien ascendant.
    this.drum(now, 76, 0.19);
    this.drum(now + 0.22, 88, 0.18);
    this.drum(now + 0.44, 64, 0.22);

    [146.83, 220, 329.63].forEach((frequency, index) => {
      this.tone(frequency, {
        at: now + 0.34 + index * 0.11,
        duration: 0.72 - index * 0.08,
        endFrequency: frequency * 1.06,
        gain: 0.1,
        type: index === 1 ? "triangle" : "sine",
        filterFrequency: 1_100,
      });
    });
  }

  defeat(): void {
    if (this.fileAudio.playSfx("defeat")) return;
    const now = this.readyTime();
    if (now === null) return;

    this.noise({
      at: now,
      duration: 0.9,
      gain: 0.08,
      filterType: "lowpass",
      filterFrequency: 380,
      endFilterFrequency: 70,
    });
    this.tone(245, {
      at: now,
      duration: 0.85,
      endFrequency: 58,
      gain: 0.15,
      type: "sawtooth",
      filterFrequency: 650,
    });
    this.tone(154, {
      at: now + 0.08,
      duration: 0.92,
      endFrequency: 42,
      gain: 0.11,
      type: "triangle",
      filterFrequency: 480,
    });
  }

  /** Arrête les boucles, déconnecte le graphe et ferme le contexte. */
  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    for (const voice of [...this.sceneVoices]) voice.dispose();
    this.musicRequest++; this.requestedMusic = null; this.requestedAmbience = null;
    this.fileAudio.dispose();

    if (this.context) {
      this.stopCloak(this.context.currentTime, true);
      if (this.ambienceVoice) {
        const voice = this.ambienceVoice;
        this.ambienceVoice = null;
        this.stopAmbienceVoice(voice, this.context.currentTime, 0);
      }
    }

    const context = this.context;
    this.music?.disconnect();
    this.effects?.disconnect();
    this.master?.disconnect();
    this.music = null;
    this.effects = null;
    this.master = null;
    this.context = null;

    if (context && context.state !== "closed") {
      void context.close().catch(() => undefined);
    }
  }

  // -------------------------------------------------------------------------
  // Outils de synthèse internes
  // -------------------------------------------------------------------------

  /** Renvoie l'instant audio courant uniquement lorsque le moteur est prêt. */
  private normalizedGain(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(1, value));
  }

  private targetMasterGain(): number {
    return this.paused || this.muted ? 0 : OUTPUT_HEADROOM * this.masterVolume;
  }

  private applyMix(fadeSeconds = 0.025): void {
    const context = this.context;
    if (!context) return;
    const now = context.currentTime;
    this.rampGain(this.master, this.targetMasterGain(), now, fadeSeconds);
    this.rampGain(this.music, this.musicVolume, now, fadeSeconds);
    this.rampGain(this.effects, this.effectsVolume, now, fadeSeconds);
  }

  private rampGain(
    node: GainNode | null,
    target: number,
    at: number,
    duration: number,
  ): void {
    if (!node) return;
    const parameter = node.gain;
    parameter.cancelScheduledValues(at);
    parameter.setValueAtTime(parameter.value, at);
    parameter.linearRampToValueAtTime(
      Math.max(0, target),
      at + Math.max(0.005, duration),
    );
  }

  private readyTime(): number | null {
    if (
      this.disposed ||
      this.paused ||
      !this.context ||
      !this.master ||
      !this.effects ||
      this.context.state !== "running"
    ) {
      return null;
    }

    return this.context.currentTime;
  }

  /** Synthétise une note avec une attaque brève et une extinction douce. */
  private tone(frequency: number, options: ToneOptions = {}): void {
    const context = this.context;
    const effects = this.effects;
    if (!context || !effects) return;

    const start = options.at ?? context.currentTime;
    const duration = Math.max(0.025, options.duration ?? 0.12);
    const end = start + duration;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const filter = context.createBiquadFilter();

    oscillator.type = options.type ?? "sine";
    oscillator.frequency.setValueAtTime(Math.max(1, frequency), start);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(1, options.endFrequency ?? frequency),
      end,
    );

    filter.type = "lowpass";
    filter.frequency.value = options.filterFrequency ?? 4_800;
    filter.Q.value = 0.55;

    envelope.gain.setValueAtTime(SILENCE, start);
    envelope.gain.exponentialRampToValueAtTime(
      Math.max(SILENCE, options.gain ?? 0.12),
      start + Math.min(0.012, duration * 0.2),
    );
    envelope.gain.exponentialRampToValueAtTime(SILENCE, end);

    oscillator.connect(filter);
    filter.connect(envelope);
    envelope.connect(effects);
    oscillator.start(start);
    oscillator.stop(end + 0.02);

    oscillator.addEventListener(
      "ended",
      () => {
        oscillator.disconnect();
        filter.disconnect();
        envelope.disconnect();
      },
      { once: true },
    );
  }

  /** Produit un souffle filtré, utilisé pour impacts, lames et énergie. */
  private noise(options: NoiseOptions = {}): void {
    const context = this.context;
    const effects = this.effects;
    if (!context || !effects) return;

    const start = options.at ?? context.currentTime;
    const duration = Math.max(0.035, options.duration ?? 0.15);
    const end = start + duration;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();

    source.buffer = this.makeNoiseBuffer(duration + 0.03);
    filter.type = options.filterType ?? "bandpass";
    filter.frequency.setValueAtTime(
      Math.max(20, options.filterFrequency ?? 1_200),
      start,
    );
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(
        20,
        options.endFilterFrequency ?? options.filterFrequency ?? 1_200,
      ),
      end,
    );
    filter.Q.value = options.filterType === "lowpass" ? 0.7 : 1.1;

    envelope.gain.setValueAtTime(SILENCE, start);
    envelope.gain.exponentialRampToValueAtTime(
      Math.max(SILENCE, options.gain ?? 0.12),
      start + Math.min(0.008, duration * 0.15),
    );
    envelope.gain.exponentialRampToValueAtTime(SILENCE, end);

    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(effects);
    source.start(start);
    source.stop(end + 0.015);

    source.addEventListener(
      "ended",
      () => {
        source.disconnect();
        filter.disconnect();
        envelope.disconnect();
      },
      { once: true },
    );
  }

  /** Tambour synthétique : membrane grave accompagnée d'un léger claquement. */
  private drum(at: number, frequency: number, gain: number): void {
    this.tone(frequency, {
      at,
      duration: 0.24,
      endFrequency: Math.max(32, frequency * 0.42),
      gain,
      type: "sine",
      filterFrequency: 620,
    });
    this.noise({
      at,
      duration: 0.055,
      gain: gain * 0.45,
      filterType: "lowpass",
      filterFrequency: 680,
      endFilterFrequency: 160,
    });
  }

  /** Assemble une ambiance continue et l'envoie exclusivement vers la musique. */
  private createAmbienceVoice(
    biome: GameAudioBiome,
    at: number,
    fadeSeconds: number,
  ): AmbienceVoice | null {
    const context = this.context;
    const music = this.music;
    if (!context || !music) return null;

    const gain = context.createGain();
    const sources: AudioScheduledSourceNode[] = [];
    const nodes: AudioNode[] = [];
    const targetGain = 0.34;

    gain.gain.setValueAtTime(0, at);
    if (fadeSeconds > 0) {
      gain.gain.linearRampToValueAtTime(targetGain, at + fadeSeconds);
    } else {
      gain.gain.setValueAtTime(targetGain, at);
    }
    gain.connect(music);

    const addOscillator = (
      frequency: number,
      type: OscillatorType,
      level: number,
    ) => {
      const oscillator = context.createOscillator();
      const levelGain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      levelGain.gain.value = level;
      oscillator.connect(levelGain);
      levelGain.connect(gain);
      oscillator.start(at);
      sources.push(oscillator);
      nodes.push(levelGain);
    };

    const addNoise = (
      filterType: BiquadFilterType,
      filterFrequency: number,
      level: number,
      q = 0.7,
    ) => {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const levelGain = context.createGain();
      source.buffer = this.makeNoiseBuffer(2.4);
      source.loop = true;
      filter.type = filterType;
      filter.frequency.value = filterFrequency;
      filter.Q.value = q;
      levelGain.gain.value = level;
      source.connect(filter);
      filter.connect(levelGain);
      levelGain.connect(gain);
      source.start(at);
      sources.push(source);
      nodes.push(filter, levelGain);
    };

    switch (biome) {
      case "ship":
        addOscillator(42, "triangle", 0.11);
        addOscillator(61, "sine", 0.035);
        addNoise("lowpass", 300, 0.035);
        break;
      case "jungle":
        addOscillator(58, "triangle", 0.035);
        addNoise("bandpass", 850, 0.07, 0.45);
        addNoise("lowpass", 2_200, 0.025);
        break;
      case "ice":
        addOscillator(118, "sine", 0.025);
        addOscillator(920, "sine", 0.008);
        addNoise("bandpass", 1_100, 0.075, 0.35);
        break;
      case "volcano":
        addOscillator(34, "sine", 0.12);
        addOscillator(47, "triangle", 0.06);
        addNoise("lowpass", 180, 0.09);
        break;
      case "swamp":
        addOscillator(48, "triangle", 0.045);
        addNoise("bandpass", 520, 0.08, 0.55);
        addNoise("lowpass", 1_500, 0.035);
        break;
      case "desert":
        addOscillator(72, "sine", 0.025);
        addNoise("bandpass", 1_650, 0.085, 0.28);
        break;
      case "ocean":
        addOscillator(39, "sine", 0.08);
        addOscillator(126, "sine", 0.018);
        addNoise("lowpass", 460, 0.07);
        break;
      case "fungal":
        addOscillator(54, "triangle", 0.045);
        addOscillator(216, "sine", 0.012);
        addNoise("bandpass", 730, 0.055, 0.7);
        break;
      case "ceremony-brazier":
        addNoise("lowpass", 210, 0.11);
        addNoise("bandpass", 1_380, 0.029, 0.63);
        break;
      case "ruins":
        addOscillator(31, "sine", 0.055);
        addOscillator(388, "sine", 0.012);
        addNoise("bandpass", 960, 0.035, 1.2);
        break;
      case "homeworld-city": {
        // Homeworld capital: wind over basalt, a distant crowd murmur and
        // far forge strikes. Fully synthesized; follows music/master/pause.
        addNoise("lowpass", 320, 0.06);
        const murmurLevel = context.createGain();
        murmurLevel.gain.value = 0.05;
        murmurLevel.connect(gain);
        nodes.push(murmurLevel);
        for (const [frequency, q, rate] of [[420, 1.1, 0.23], [760, 1.4, 0.37], [1_180, 2.2, 0.51]] as const) {
          const source = context.createBufferSource();
          const filter = context.createBiquadFilter();
          const swell = context.createGain();
          const lfo = context.createOscillator();
          const lfoDepth = context.createGain();
          source.buffer = this.makeNoiseBuffer(3.1);
          source.loop = true;
          filter.type = "bandpass";
          filter.frequency.value = frequency;
          filter.Q.value = q;
          swell.gain.value = 0.6;
          lfo.frequency.value = rate;
          lfoDepth.gain.value = 0.4;
          lfo.connect(lfoDepth);
          lfoDepth.connect(swell.gain);
          source.connect(filter);
          filter.connect(swell);
          swell.connect(murmurLevel);
          source.start(at);
          lfo.start(at);
          sources.push(source, lfo);
          nodes.push(filter, swell, lfoDepth);
        }
        const forge = context.createBufferSource();
        const forgeTone = context.createBiquadFilter();
        const forgeLevel = context.createGain();
        forge.buffer = this.makeForgeStrikesBuffer();
        forge.loop = true;
        forgeTone.type = "lowpass";
        forgeTone.frequency.value = 2_400;
        forgeLevel.gain.value = 0.07;
        forge.connect(forgeTone);
        forgeTone.connect(forgeLevel);
        forgeLevel.connect(gain);
        forge.start(at);
        sources.push(forge);
        nodes.push(forgeTone, forgeLevel);
        break;
      }
    }

    const movement = context.createOscillator();
    const movementDepth = context.createGain();
    movement.type = "sine";
    movement.frequency.value = biome === "jungle" ? 0.12 : 0.075;
    movementDepth.gain.value = biome === "volcano" ? 0.025 : 0.016;
    movement.connect(movementDepth);
    movementDepth.connect(gain.gain);
    movement.start(at);
    sources.push(movement);
    nodes.push(movementDepth);

    return { biome, gain, sources, nodes };
  }

  private stopAmbienceVoice(
    voice: AmbienceVoice,
    at: number,
    fadeSeconds: number,
  ): void {
    const fade = Math.max(0, fadeSeconds);
    const stopAt = at + fade;
    const parameter = voice.gain.gain;
    parameter.cancelScheduledValues(at);
    parameter.setValueAtTime(parameter.value, at);
    if (fade > 0) {
      parameter.linearRampToValueAtTime(0, stopAt);
    } else {
      parameter.setValueAtTime(0, at);
    }

    voice.sources.forEach((source) => {
      try {
        source.stop(stopAt + 0.015);
      } catch {
        // Les appels répétés de nettoyage restent sans effet sur la partie.
      }
    });

    const cleanup = () => {
      voice.sources.forEach((source) => source.disconnect());
      voice.nodes.forEach((node) => node.disconnect());
      voice.gain.disconnect();
    };

    if (fade === 0) {
      cleanup();
      return;
    }

    globalThis.setTimeout(cleanup, (fade + 0.04) * 1_000);
  }

  /** Crée un buffer de bruit blanc à la demande, sans fichier sonore. */
  /**
   * Loop of distant forge hammer strikes for the Homeworld city ambience:
   * irregular metallic hits (inharmonic decaying partials) in a 9.7 s loop,
   * deterministic so the loop is identical every visit.
   */
  private makeForgeStrikesBuffer(): AudioBuffer {
    const context = this.context!;
    const duration = 9.7;
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
    const channel = buffer.getChannelData(0);
    const strikes: readonly (readonly [number, number])[] = [[0.4, 1], [1.15, 0.7], [1.9, 0.85], [4.6, 0.55], [5.25, 0.9], [7.8, 0.6]];
    const partials: readonly (readonly [number, number, number])[] = [[523, 1, 7], [1_391, 0.55, 11], [2_237, 0.35, 16], [3_310, 0.18, 22]];
    for (const [start, strength] of strikes) {
      const first = Math.floor(start * rate);
      const length = Math.min(channel.length - first, Math.floor(0.9 * rate));
      for (let index = 0; index < length; index += 1) {
        const time = index / rate;
        let sample = 0;
        for (const [frequency, level, decay] of partials) sample += level * Math.sin(2 * Math.PI * frequency * time) * Math.exp(-decay * time);
        channel[first + index] += strength * 0.45 * sample;
      }
    }
    return buffer;
  }

  private makeNoiseBuffer(duration: number): AudioBuffer {
    const context = this.context!;
    const frameCount = Math.max(1, Math.ceil(context.sampleRate * duration));
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const channel = buffer.getChannelData(0);

    for (let index = 0; index < frameCount; index += 1) {
      channel[index] = Math.random() * 2 - 1;
    }

    return buffer;
  }

  /** Éteint progressivement le bourdonnement persistant du camouflage. */
  private stopCloak(at: number, immediate = false): void {
    const voice = this.cloakVoice;
    if (!voice) return;

    this.cloakVoice = null;
    const stopAt = immediate ? at : at + 0.12;

    voice.gain.gain.cancelScheduledValues(at);
    voice.gain.gain.setValueAtTime(
      immediate ? SILENCE : Math.max(SILENCE, voice.gain.gain.value),
      at,
    );

    if (!immediate) {
      voice.gain.gain.exponentialRampToValueAtTime(SILENCE, stopAt);
    }

    voice.sources.forEach((source) => {
      try {
        source.stop(stopAt + 0.01);
      } catch {
        // Une source déjà arrêtée ne nécessite aucune autre action.
      }
    });

    const cleanupDelay = Math.max(0, (stopAt - at + 0.03) * 1_000);
    globalThis.setTimeout(() => {
      voice.sources.forEach((source) => source.disconnect());
      voice.gain.disconnect();
    }, cleanupDelay);
  }
}
