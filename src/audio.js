// WebAudio Lisbon Soundscape Synthesizer - headless profile logic lives in src/audio/profile.js
import { FADO_TRACKS } from './data.js';
import { clamp } from './shared/geometry.js';
import {
  EMPTY_PROFILE,
  computeSoundscapeProfile,
  FADO_MELODY_STEPS,
  FADO_CHORDS,
  FOLK_MELODY_STEPS,
  FOLK_CHORDS,
  CATHEDRAL_ORGAN_CHORDS
} from './audio/profile.js';
import { PT_AUDIO_MANIFEST } from './audio/ptManifest.js';

export { computeSoundscapeProfile, PT_AUDIO_MANIFEST };

export class LisboaSoundEngine {
  constructor({
    audioContextFactory = null,
    audioElementFactory = null,
    speechAudioFactory = null,
    speechSynth = null
  } = {}) {
    this.audioContextFactory = audioContextFactory;
    this.audioElementFactory = audioElementFactory;
    this.speechAudioFactory = speechAudioFactory;
    this.speechSynth = speechSynth;
    this.lastAmbientSpeechAt = 0;
    this.spokenHistory = [];
    this.dialogueTimer = null;
    this.dialogueSeq = 0;
    this.activeConversation = null;
    this.speechAudioEl = null;
    this.serverTtsUnavailable = false;
    this.cachedPtPtVoices = [];
    if (!this.speechSynth && typeof window !== 'undefined' && window.speechSynthesis) {
      const refreshVoices = () => {
        try {
          const list = window.speechSynthesis.getVoices?.() || [];
          this.cachedPtPtVoices = list.filter(
            (v) =>
              /^pt[-_]PT$/i.test(String(v.lang || '').trim()) ||
              /Portuguese\s*\(\s*Portugal\s*\)|portugu[eê]s\s*\(\s*Portugal\s*\)/i.test(String(v.name || ''))
          );
        } catch {
          // Ignore voice enumeration errors
        }
      };
      refreshVoices();
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
      } catch {
        // Ignore
      }
    }
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.disposed = false;

    this.profile = { ...EMPTY_PROFILE };

    // Real Public Domain Portuguese Fado MP3 playlist player (Library of Congress 1916-1922)
    this.fadoAudioEl = null;
    this.fadoTrackIndex = 0;
    this.realFadoFailed = false;
    this.realFadoActive = false;

    // Web Audio buses
    this.masterGain = null;
    this.bakeryBus = null;
    this.fadoBus = null;
    this.folkBus = null;
    this.grillBus = null;
    this.cafeBus = null;
    this.metroBus = null;
    this.ferryBus = null;
    this.organBus = null;
    this.vinylBus = null;
    this.riverBus = null;
    this.rainBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;

    // Schedulers
    this.crackleTimer = null;
    this.fadoTimer = null;
    this.folkTimer = null;
    this.cafeTimer = null;
    this.railTimer = null;
    this.organTimer = null;
    this.fadoStepIndex = 0;
    this.folkStepIndex = 0;
    this.organChordIndex = 0;
    this.cafeTickCount = 0;
  }

  isMuted() {
    return this.muted;
  }

  isUnlocked() {
    return this.unlocked;
  }

  getProfile() {
    return this.profile;
  }

  getCurrentFadoTrack() {
    return FADO_TRACKS[this.fadoTrackIndex % FADO_TRACKS.length] || null;
  }

  setFadoTrackIndex(index) {
    if (!Number.isFinite(index) || FADO_TRACKS.length === 0) return this.getCurrentFadoTrack();
    const normalized = ((Math.floor(index) % FADO_TRACKS.length) + FADO_TRACKS.length) % FADO_TRACKS.length;
    if (normalized === this.fadoTrackIndex) return this.getCurrentFadoTrack();
    this.fadoTrackIndex = normalized;
    if (!this.disposed && !this.muted && this.profile.fadoMusic >= 0.05) {
      this.loadAndPlayFadoTrack(true);
    }
    return this.getCurrentFadoTrack();
  }

  isUsingRealFadoAudio() {
    return this.realFadoActive && !this.realFadoFailed;
  }

  createAudioContext() {
    if (typeof this.audioContextFactory === 'function') {
      return this.audioContextFactory();
    }
    if (typeof window === 'undefined') return null;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    return Ctor ? new Ctor() : null;
  }

  ensureFadoAudioElement() {
    if (this.fadoAudioEl || this.realFadoFailed) return this.fadoAudioEl;
    let el = null;
    if (typeof this.audioElementFactory === 'function') {
      el = this.audioElementFactory();
    } else if (typeof Audio === 'function') {
      el = new Audio();
    }
    if (!el) return null;

    el.preload = 'auto';
    el.loop = false;
    el.volume = 0;
    if (typeof el.addEventListener === 'function') {
      el.addEventListener('ended', () => {
        this.fadoTrackIndex = (this.fadoTrackIndex + 1) % FADO_TRACKS.length;
        if (!this.disposed && !this.muted && this.profile.fadoMusic >= 0.05) {
          this.loadAndPlayFadoTrack(true);
        }
      });
      el.addEventListener('error', () => {
        this.realFadoFailed = true;
        this.realFadoActive = false;
        this.applyGains();
      });
    }

    this.fadoAudioEl = el;
    return el;
  }

  loadAndPlayFadoTrack(forceReload = false) {
    const el = this.ensureFadoAudioElement();
    const track = this.getCurrentFadoTrack();
    if (!el || !track || this.realFadoFailed) return false;

    if (forceReload || !el.src || !el.src.endsWith(track.src.replace('./', ''))) {
      el.src = track.src;
    }

    el.volume = this.muted ? 0 : clamp(this.profile.fadoMusic * 0.72, 0, 0.82);
    this.realFadoActive = true;

    try {
      const p = el.play?.();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Fallback cleanly to procedural Fado if play() rejected
          this.realFadoActive = false;
          this.applyGains();
        });
      }
    } catch {
      this.realFadoActive = false;
    }
    this.applyGains();
    return true;
  }

  nextFadoTrack() {
    this.fadoTrackIndex = (this.fadoTrackIndex + 1) % FADO_TRACKS.length;
    if (this.unlocked && !this.muted && this.profile.fadoMusic >= 0.05) {
      this.loadAndPlayFadoTrack(true);
    }
    return this.getCurrentFadoTrack();
  }

  syncFadoMediaElement() {
    if (!this.fadoAudioEl || this.realFadoFailed) return;
    if (this.muted || !this.unlocked || this.profile.fadoMusic < 0.05) {
      this.fadoAudioEl.volume = 0;
      if (typeof this.fadoAudioEl.pause === 'function' && !this.fadoAudioEl.paused) {
        this.fadoAudioEl.pause();
      }
      this.realFadoActive = false;
      return;
    }
    this.loadAndPlayFadoTrack(false);
  }

  buildNoiseBuffer(ctx, durationSeconds = 3.5) {
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.floor(sampleRate * durationSeconds);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08, -1, 1);
      b6 = white * 0.115926;
    }
    return buffer;
  }

  unlock() {
    if (this.disposed) return false;
    if (!this.ctx) {
      const ctx = this.createAudioContext();
      if (!ctx) return false;
      this.ctx = ctx;
      this.initGraph(ctx);
    }
    this.ensureFadoAudioElement();
    this.ensureSpeechAudioElement();
    const synth = this.getSpeechSynth();
    try {
      const list = synth?.getVoices?.() || [];
      if (!this.speechSynth && list.length > 0) {
        this.cachedPtPtVoices = list.filter(
          (v) =>
            /^pt[-_]PT$/i.test(String(v.lang || '').trim()) ||
            /Portuguese\s*\(\s*Portugal\s*\)|portugu[eê]s\s*\(\s*Portugal\s*\)/i.test(String(v.name || ''))
        );
      }
      if (synth?.paused) synth.resume?.();
    } catch {
      // Ignore speechSynthesis warmup errors
    }
    if (typeof this.ctx.resume === 'function' && this.ctx.state === 'suspended') {
      try {
        this.ctx.resume();
      } catch {
        // Ignore resume rejection if called outside gesture
      }
    }
    this.unlocked = true;
    this.syncFadoMediaElement();
    this.applyGains();
    return true;
  }

  createBus(ctx, initialGain = 0) {
    const bus = ctx.createGain();
    bus.gain.value = initialGain;
    bus.connect(this.masterGain);
    return bus;
  }

  initGraph(ctx) {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.78;
    this.masterGain.connect(ctx.destination);

    this.bakeryBus = this.createBus(ctx, 0);
    this.fadoBus = this.createBus(ctx, 0);
    this.folkBus = this.createBus(ctx, 0);
    this.grillBus = this.createBus(ctx, 0);
    this.cafeBus = this.createBus(ctx, 0);
    this.metroBus = this.createBus(ctx, 0);
    this.ferryBus = this.createBus(ctx, 0);
    this.organBus = this.createBus(ctx, 0);
    this.vinylBus = this.createBus(ctx, 0);
    this.riverBus = this.createBus(ctx, 0);
    this.rainBus = this.createBus(ctx, 0);
    this.sfxBus = this.createBus(ctx, 0.65);

    this.noiseBuffer = this.buildNoiseBuffer(ctx, 3.5);

    this.setupBakeryOvenBed(ctx);
    this.setupGrillSizzleBed(ctx);
    this.setupCafeBed(ctx);
    this.setupMetroRumbleBed(ctx);
    this.setupFerryEngineBed(ctx);
    this.setupVinylBed(ctx);
    this.setupRiverWaterBed(ctx);
    this.setupRainBed(ctx);
    this.startSchedulers();
  }

  setupBakeryOvenBed(ctx) {
    const hearthSrc = ctx.createBufferSource();
    hearthSrc.buffer = this.noiseBuffer;
    hearthSrc.loop = true;

    const hearthFilter = ctx.createBiquadFilter();
    hearthFilter.type = 'lowpass';
    hearthFilter.frequency.value = 185;
    hearthFilter.Q.value = 1.4;

    const draftLfo = ctx.createOscillator();
    draftLfo.type = 'sine';
    draftLfo.frequency.value = 0.34;
    const draftDepth = ctx.createGain();
    draftDepth.gain.value = 55;
    draftLfo.connect(draftDepth);
    draftDepth.connect(hearthFilter.frequency);

    const hearthGain = ctx.createGain();
    hearthGain.gain.value = 0.85;

    hearthSrc.connect(hearthFilter);
    hearthFilter.connect(hearthGain);
    hearthGain.connect(this.bakeryBus);
    hearthSrc.start();
    draftLfo.start();

    const flameSrc = ctx.createBufferSource();
    flameSrc.buffer = this.noiseBuffer;
    flameSrc.loop = true;

    const flameFilter = ctx.createBiquadFilter();
    flameFilter.type = 'bandpass';
    flameFilter.frequency.value = 480;
    flameFilter.Q.value = 1.8;

    const flameGain = ctx.createGain();
    flameGain.gain.value = 0.24;

    flameSrc.connect(flameFilter);
    flameFilter.connect(flameGain);
    flameGain.connect(this.bakeryBus);
    flameSrc.start();
  }

  setupGrillSizzleBed(ctx) {
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = this.noiseBuffer;
    hissSrc.loop = true;

    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.value = 4600;
    hissFilter.Q.value = 0.9;

    const sizzleLfo = ctx.createOscillator();
    sizzleLfo.type = 'sine';
    sizzleLfo.frequency.value = 0.62;
    const sizzleDepth = ctx.createGain();
    sizzleDepth.gain.value = 0.14;

    const hissGain = ctx.createGain();
    hissGain.gain.value = 0.34;
    sizzleLfo.connect(sizzleDepth);
    sizzleDepth.connect(hissGain.gain);

    hissSrc.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(this.grillBus);
    hissSrc.start();
    sizzleLfo.start();

    const coalSrc = ctx.createBufferSource();
    coalSrc.buffer = this.noiseBuffer;
    coalSrc.loop = true;

    const coalFilter = ctx.createBiquadFilter();
    coalFilter.type = 'lowpass';
    coalFilter.frequency.value = 240;

    const coalGain = ctx.createGain();
    coalGain.gain.value = 0.38;

    coalSrc.connect(coalFilter);
    coalFilter.connect(coalGain);
    coalGain.connect(this.grillBus);
    coalSrc.start();
  }

  setupCafeBed(ctx) {
    const salonSrc = ctx.createBufferSource();
    salonSrc.buffer = this.noiseBuffer;
    salonSrc.loop = true;

    const salonFilter = ctx.createBiquadFilter();
    salonFilter.type = 'bandpass';
    salonFilter.frequency.value = 390;
    salonFilter.Q.value = 1.2;

    const salonGain = ctx.createGain();
    salonGain.gain.value = 0.22;

    salonSrc.connect(salonFilter);
    salonFilter.connect(salonGain);
    salonGain.connect(this.cafeBus);
    salonSrc.start();

    const boilerOsc = ctx.createOscillator();
    boilerOsc.type = 'sine';
    boilerOsc.frequency.value = 118;
    const boilerGain = ctx.createGain();
    boilerGain.gain.value = 0.04;
    boilerOsc.connect(boilerGain);
    boilerGain.connect(this.cafeBus);
    boilerOsc.start();
  }

  setupMetroRumbleBed(ctx) {
    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = this.noiseBuffer;
    rumbleSrc.loop = true;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.value = 135;
    rumbleFilter.Q.value = 1.8;

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.92;

    rumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.metroBus);
    rumbleSrc.start();

    const motorOsc = ctx.createOscillator();
    motorOsc.type = 'triangle';
    motorOsc.frequency.value = 64;

    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 150;

    const motorGain = ctx.createGain();
    motorGain.gain.value = 0.14;

    motorOsc.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(this.metroBus);
    motorOsc.start();

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 460;
    windFilter.Q.value = 1.4;

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.45;
    const windDepth = ctx.createGain();
    windDepth.gain.value = 160;
    windLfo.connect(windDepth);
    windDepth.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.25;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.metroBus);
    windSrc.start();
    windLfo.start();
  }

  setupFerryEngineBed(ctx) {
    // Low marine catamaran engine pulse + foaming bow wake spray
    const engOsc = ctx.createOscillator();
    engOsc.type = 'sawtooth';
    engOsc.frequency.value = 50;

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 110;

    const engGain = ctx.createGain();
    engGain.gain.value = 0.16;

    engOsc.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(this.ferryBus);
    engOsc.start();

    const wakeSrc = ctx.createBufferSource();
    wakeSrc.buffer = this.noiseBuffer;
    wakeSrc.loop = true;

    const wakeFilter = ctx.createBiquadFilter();
    wakeFilter.type = 'bandpass';
    wakeFilter.frequency.value = 880;
    wakeFilter.Q.value = 0.8;

    const wakeGain = ctx.createGain();
    wakeGain.gain.value = 0.28;

    wakeSrc.connect(wakeFilter);
    wakeFilter.connect(wakeGain);
    wakeGain.connect(this.ferryBus);
    wakeSrc.start();
  }

  setupVinylBed(ctx) {
    const vinylSrc = ctx.createBufferSource();
    vinylSrc.buffer = this.noiseBuffer;
    vinylSrc.loop = true;

    const vinylFilter = ctx.createBiquadFilter();
    vinylFilter.type = 'bandpass';
    vinylFilter.frequency.value = 3200;
    vinylFilter.Q.value = 1.1;

    const vinylGain = ctx.createGain();
    vinylGain.gain.value = 0.09;

    vinylSrc.connect(vinylFilter);
    vinylFilter.connect(vinylGain);
    vinylGain.connect(this.vinylBus);
    vinylSrc.start();
  }

  setupRiverWaterBed(ctx) {
    const currentSrc = ctx.createBufferSource();
    currentSrc.buffer = this.noiseBuffer;
    currentSrc.loop = true;

    const currentFilter = ctx.createBiquadFilter();
    currentFilter.type = 'bandpass';
    currentFilter.frequency.value = 420;
    currentFilter.Q.value = 0.65;

    const currentGain = ctx.createGain();
    currentGain.gain.value = 0.34;

    currentSrc.connect(currentFilter);
    currentFilter.connect(currentGain);
    currentGain.connect(this.riverBus);
    currentSrc.start();

    const waveSrc = ctx.createBufferSource();
    waveSrc.buffer = this.noiseBuffer;
    waveSrc.loop = true;

    const waveFilter = ctx.createBiquadFilter();
    waveFilter.type = 'lowpass';
    waveFilter.frequency.value = 620;
    waveFilter.Q.value = 0.9;

    const waveLfo = ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.value = 0.15;
    const waveFreqDepth = ctx.createGain();
    waveFreqDepth.gain.value = 260;
    waveLfo.connect(waveFreqDepth);
    waveFreqDepth.connect(waveFilter.frequency);

    const waveGain = ctx.createGain();
    waveGain.gain.value = 0.46;

    const ampLfo = ctx.createOscillator();
    ampLfo.type = 'sine';
    ampLfo.frequency.value = 0.21;
    const ampDepth = ctx.createGain();
    ampDepth.gain.value = 0.18;
    ampLfo.connect(ampDepth);
    ampDepth.connect(waveGain.gain);

    waveSrc.connect(waveFilter);
    waveFilter.connect(waveGain);
    waveGain.connect(this.riverBus);
    waveSrc.start();
    waveLfo.start();
    ampLfo.start();

    const shimmerSrc = ctx.createBufferSource();
    shimmerSrc.buffer = this.noiseBuffer;
    shimmerSrc.loop = true;

    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.value = 1850;
    shimmerFilter.Q.value = 2.2;

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.08;

    shimmerSrc.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(this.riverBus);
    shimmerSrc.start();
  }

  setupRainBed(ctx) {
    // Authentic Atlantic rainfall patter across Lisbon limestone & terracotta roofs
    const patterSrc = ctx.createBufferSource();
    patterSrc.buffer = this.noiseBuffer;
    patterSrc.loop = true;

    const patterFilter = ctx.createBiquadFilter();
    patterFilter.type = 'bandpass';
    patterFilter.frequency.value = 1850;
    patterFilter.Q.value = 0.75;

    const patterGain = ctx.createGain();
    patterGain.gain.value = 0.36;

    patterSrc.connect(patterFilter);
    patterFilter.connect(patterGain);
    patterGain.connect(this.rainBus);
    patterSrc.start();

    const gustSrc = ctx.createBufferSource();
    gustSrc.buffer = this.noiseBuffer;
    gustSrc.loop = true;

    const gustFilter = ctx.createBiquadFilter();
    gustFilter.type = 'lowpass';
    gustFilter.frequency.value = 520;

    const gustGain = ctx.createGain();
    gustGain.gain.value = 0.28;

    gustSrc.connect(gustFilter);
    gustFilter.connect(gustGain);
    gustGain.connect(this.rainBus);
    gustSrc.start();
  }

  startSchedulers() {
    if (!this.crackleTimer) {
      this.crackleTimer = setInterval(() => {
        if (this.disposed || this.muted || !this.ctx) return;
        if (this.profile.bakeryFire >= 0.05 && Math.random() < 0.65) {
          this.triggerOvenCrackle();
        }
        if (this.profile.grillSizzle >= 0.05 && Math.random() < 0.78) {
          this.triggerGrillPop();
        }
        if (this.profile.vinylCrackle >= 0.05 && Math.random() < 0.52) {
          this.triggerVinylTick();
        }
      }, 170);
      this.crackleTimer.unref?.();
    }

    // Procedural Fado sequencer acts as seamless fallback only when real Fado MP3s are not actively playing
    if (!this.fadoTimer) {
      this.fadoTimer = setInterval(() => {
        if (
          this.disposed ||
          this.muted ||
          !this.ctx ||
          this.profile.fadoMusic < 0.05 ||
          this.isUsingRealFadoAudio()
        ) {
          return;
        }
        this.playNextFadoStep();
      }, 410);
      this.fadoTimer.unref?.();
    }

    if (!this.folkTimer) {
      this.folkTimer = setInterval(() => {
        if (
          this.disposed ||
          this.muted ||
          !this.ctx ||
          this.profile.fadoMusic >= 0.05 ||
          this.profile.cathedralOrgan >= 0.05 ||
          this.profile.folkGuitar < 0.05
        ) {
          return;
        }
        this.playNextFolkStep();
      }, 460);
      this.folkTimer.unref?.();
    }

    if (!this.cafeTimer) {
      this.cafeTimer = setInterval(() => {
        if (this.disposed || this.muted || !this.ctx || this.profile.cafeSteam < 0.05) return;
        this.cafeTickCount += 1;
        if (this.cafeTickCount % 3 === 1) {
          this.triggerEspressoSteam();
        } else {
          this.triggerCupClink();
        }
      }, 1450);
      this.cafeTimer.unref?.();
    }

    if (!this.railTimer) {
      this.railTimer = setInterval(() => {
        if (this.disposed || this.muted || !this.ctx || this.profile.metroRumble < 0.05) return;
        if (this.profile.metroRiding) {
          this.triggerRailClack();
        }
      }, 480);
      this.railTimer.unref?.();
    }

    if (!this.organTimer) {
      this.organTimer = setInterval(() => {
        if (
          this.disposed ||
          this.muted ||
          !this.ctx ||
          this.profile.fadoMusic >= 0.05 ||
          this.profile.cathedralOrgan < 0.05
        ) {
          return;
        }
        this.playNextOrganChord();
      }, 3600);
      this.organTimer.unref?.();
    }
  }

  triggerOvenCrackle() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.bakeryBus) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1900 + Math.random() * 2400;
    bp.Q.value = 3.2 + Math.random() * 3.0;

    const env = ctx.createGain();
    const peak = (0.12 + Math.random() * 0.22) * this.profile.bakeryFire;
    const decay = 0.018 + Math.random() * 0.032;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.bakeryBus);
    src.start(now, Math.random() * 2.5, decay + 0.02);
  }

  triggerGrillPop() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.grillBus) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 3600 + Math.random() * 3400;
    hp.Q.value = 2.4 + Math.random() * 2.0;

    const env = ctx.createGain();
    const peak = (0.14 + Math.random() * 0.2) * this.profile.grillSizzle;
    const decay = 0.04 + Math.random() * 0.085;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.grillBus);
    src.start(now, Math.random() * 2.4, decay + 0.02);
  }

  triggerEspressoSteam() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.cafeBus) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 1.15);
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    const peak = 0.24 * this.profile.cafeSteam;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.14);
    env.gain.linearRampToValueAtTime(peak * 0.78, now + 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.cafeBus);
    src.start(now, Math.random() * 1.8, 1.25);
  }

  triggerCupClink() {
    const ctx = this.ctx;
    if (!ctx || !this.cafeBus) return;
    const now = ctx.currentTime;

    const baseFreq = 2500 + Math.random() * 900;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055 * this.profile.cafeSteam, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(env);
    env.connect(this.cafeBus);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  triggerRailClack() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.metroBus) return;
    const now = ctx.currentTime;

    for (const offset of [0, 0.12]) {
      const t = now + offset;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 260 + offset * 400;
      bp.Q.value = 2.8;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.32 * this.profile.metroRumble, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

      src.connect(bp);
      bp.connect(env);
      env.connect(this.metroBus);
      src.start(t, Math.random() * 2.5, 0.1);
    }
  }

  triggerVinylTick() {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.vinylBus) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3800 + Math.random() * 2600;
    bp.Q.value = 5.0;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11 * this.profile.vinylCrackle, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.vinylBus);
    src.start(now, Math.random() * 2.8, 0.02);
  }

  playNextOrganChord() {
    const ctx = this.ctx;
    if (!ctx || !this.organBus) return;
    const now = ctx.currentTime;
    const chord = CATHEDRAL_ORGAN_CHORDS[this.organChordIndex % CATHEDRAL_ORGAN_CHORDS.length];
    this.organChordIndex = (this.organChordIndex + 1) % CATHEDRAL_ORGAN_CHORDS.length;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 780;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.85);
    env.gain.linearRampToValueAtTime(0.09, now + 2.85);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 3.85);

    filter.connect(env);
    env.connect(this.organBus);

    for (const freq of chord) {
      const pipe = ctx.createOscillator();
      pipe.type = 'triangle';
      pipe.frequency.setValueAtTime(freq, now);
      pipe.connect(filter);
      pipe.start(now);
      pipe.stop(now + 3.9);
    }
  }

  pluckGuitarraPortuguesa(targetBus, freq, duration, velocity) {
    const ctx = this.ctx;
    if (!ctx || !targetBus) return;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 6.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(620, freq * 2.1), now + duration);
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    const peak = 0.14 * velocity;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    for (const detuneCents of [-4.5, 4.5]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      if (osc.detune) osc.detune.setValueAtTime(detuneCents, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.045 * velocity, now);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);
    overtone.connect(overGain);
    overGain.connect(filter);
    overtone.start(now);
    overtone.stop(now + duration * 0.5);

    filter.connect(env);
    env.connect(targetBus);
  }

  pluckViolaDeFado(targetBus, freq, duration, gainPeak) {
    const ctx = this.ctx;
    if (!ctx || !targetBus) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 920;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(targetBus);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playNextFadoStep() {
    const step = this.fadoStepIndex % FADO_MELODY_STEPS.length;
    const barIdx = Math.floor(step / 4) % FADO_CHORDS.length;
    const beatInBar = step % 4;
    const chord = FADO_CHORDS[barIdx];
    const melody = FADO_MELODY_STEPS[step];

    if (melody) {
      this.pluckGuitarraPortuguesa(this.fadoBus, melody.freq, melody.dur, melody.vel);
    }

    if (beatInBar === 0) {
      this.pluckViolaDeFado(this.fadoBus, chord.bass, 1.35, 0.16);
      this.pluckViolaDeFado(this.fadoBus, chord.notes[0], 0.65, 0.07);
    } else {
      const note = chord.notes[(beatInBar - 1) % chord.notes.length];
      this.pluckViolaDeFado(this.fadoBus, note, 0.58, 0.075);
    }

    this.fadoStepIndex = (this.fadoStepIndex + 1) % FADO_MELODY_STEPS.length;
  }

  playNextFolkStep() {
    const step = this.folkStepIndex % FOLK_MELODY_STEPS.length;
    const barIdx = Math.floor(step / 4) % FOLK_CHORDS.length;
    const beatInBar = step % 4;
    const chord = FOLK_CHORDS[barIdx];
    const melody = FOLK_MELODY_STEPS[step];

    if (melody) {
      this.pluckGuitarraPortuguesa(this.folkBus, melody.freq, melody.dur, melody.vel * 0.85);
    }

    if (beatInBar === 0) {
      this.pluckViolaDeFado(this.folkBus, chord.bass, 1.2, 0.12);
      this.pluckViolaDeFado(this.folkBus, chord.notes[0], 0.55, 0.055);
    } else {
      const note = chord.notes[(beatInBar - 1) % chord.notes.length];
      this.pluckViolaDeFado(this.folkBus, note, 0.48, 0.06);
    }

    this.folkStepIndex = (this.folkStepIndex + 1) % FOLK_MELODY_STEPS.length;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.clearDialogueQueue();
      this.stopSpeechAudioElement();
      const synth = this.getSpeechSynth();
      try {
        synth?.cancel?.();
      } catch {
        // Ignore
      }
    }
    this.syncFadoMediaElement();
    this.applyGains();
    return this.muted;
  }

  toggleMute() {
    if (!this.unlocked) {
      this.unlock();
      this.muted = false;
      this.syncFadoMediaElement();
      this.applyGains();
      return this.muted;
    }
    return this.setMuted(!this.muted);
  }

  applyGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const masterTarget = this.muted ? 0 : 0.78;
    const ramp = (param, value, tc = 0.25) => {
      if (typeof param.setTargetAtTime === 'function') {
        param.setTargetAtTime(value, now, tc);
      } else {
        param.value = value;
      }
    };

    const setMusicGain = (param, value, tc = 0.25) => {
      if (value <= 0.001) {
        if (typeof param.cancelScheduledValues === 'function') {
          param.cancelScheduledValues(now);
        }
        if (typeof param.setValueAtTime === 'function') {
          param.setValueAtTime(0, now);
        }
        param.value = 0;
        return;
      }
      ramp(param, value, tc);
    };

    const fadoActive = this.profile.fadoMusic >= 0.05;
    const organActive = !fadoActive && this.profile.cathedralOrgan >= 0.05;
    // Mute procedural Fado synth bus whenever the real 1916-1922 Portuguese Fado MP3 is playing,
    // and silence all other background music buses whenever Fado or Cathedral Organ plays!
    const proceduralFadoLevel = !fadoActive || this.isUsingRealFadoAudio() ? 0 : this.profile.fadoMusic * 0.78;
    const organLevel = organActive ? this.profile.cathedralOrgan * 0.72 : 0;
    const folkLevel = fadoActive || organActive ? 0 : this.profile.folkGuitar * 0.62;

    ramp(this.masterGain.gain, masterTarget, 0.12);
    ramp(this.bakeryBus.gain, this.profile.bakeryFire * 0.62, 0.28);
    setMusicGain(this.fadoBus.gain, proceduralFadoLevel, 0.22);
    setMusicGain(this.folkBus.gain, folkLevel, 0.25);
    ramp(this.grillBus.gain, this.profile.grillSizzle * 0.58, 0.25);
    ramp(this.cafeBus.gain, this.profile.cafeSteam * 0.68, 0.28);
    ramp(this.metroBus.gain, this.profile.metroRumble * 0.66, 0.3);
    ramp(this.ferryBus.gain, this.profile.ferryEngine * 0.56, 0.32);
    setMusicGain(this.organBus.gain, organLevel, 0.38);
    ramp(this.vinylBus.gain, this.profile.vinylCrackle * 0.55, 0.25);
    ramp(this.riverBus.gain, this.profile.riverWater * 0.52, 0.35);
    if (this.rainBus) {
      ramp(this.rainBus.gain, (this.profile.rainLevel || 0) * 0.52, 0.35);
    }
  }

  update(state) {
    const next = computeSoundscapeProfile(state);
    const prev = this.profile;
    const changed =
      Math.abs(next.bakeryFire - prev.bakeryFire) > 0.015 ||
      Math.abs(next.fadoMusic - prev.fadoMusic) > 0.015 ||
      Math.abs(next.folkGuitar - prev.folkGuitar) > 0.015 ||
      Math.abs(next.grillSizzle - prev.grillSizzle) > 0.015 ||
      Math.abs(next.cafeSteam - prev.cafeSteam) > 0.015 ||
      Math.abs(next.metroRumble - prev.metroRumble) > 0.015 ||
      Math.abs(next.ferryEngine - prev.ferryEngine) > 0.015 ||
      Math.abs(next.cathedralOrgan - prev.cathedralOrgan) > 0.015 ||
      Math.abs(next.vinylCrackle - prev.vinylCrackle) > 0.015 ||
      Math.abs(next.riverWater - prev.riverWater) > 0.015 ||
      next.metroRiding !== prev.metroRiding ||
      next.activeLabel !== prev.activeLabel;

    const enteredFado = prev.fadoMusic < 0.05 && next.fadoMusic >= 0.3;
    const leftFado = prev.fadoMusic >= 0.05 && next.fadoMusic < 0.05;
    const enteredFolk =
      next.fadoMusic < 0.05 &&
      next.cathedralOrgan < 0.05 &&
      prev.folkGuitar < 0.05 &&
      next.folkGuitar >= 0.25;
    const enteredOrgan =
      next.fadoMusic < 0.05 &&
      prev.cathedralOrgan < 0.05 &&
      next.cathedralOrgan >= 0.5;
    const enteredCafe = prev.cafeSteam < 0.05 && next.cafeSteam >= 0.5;

    this.profile = next;

    if (changed) {
      if (leftFado) {
        // Rotate to the next historical Portuguese Fado track for the player's next visit
        this.fadoTrackIndex = (this.fadoTrackIndex + 1) % FADO_TRACKS.length;
      }
      this.syncFadoMediaElement();
      if (this.unlocked && !this.muted && this.ctx) {
        if (enteredFado && !this.isUsingRealFadoAudio()) {
          this.fadoStepIndex = 0;
          this.playNextFadoStep();
        }
        if (enteredFolk) {
          this.folkStepIndex = 0;
          this.playNextFolkStep();
        }
        if (enteredOrgan) {
          this.organChordIndex = 0;
          this.playNextOrganChord();
        }
        if (enteredCafe) {
          this.cafeTickCount = 0;
          this.triggerEspressoSteam();
        }
      }
      this.applyGains();
    }
    return this.profile;
  }

  playEffect(kind) {
    if (this.disposed || this.muted || !this.unlocked || !this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (kind === 'ferry-horn') {
      // Deep warm Tagus Transtejo catamaran departure horn (C3 + E3 twin brass blast)
      for (const freq of [130.81, 164.81]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 420;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.11, now + 0.14);
        env.gain.linearRampToValueAtTime(0.09, now + 0.85);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
        osc.connect(lp);
        lp.connect(env);
        env.connect(this.sfxBus);
        osc.start(now);
        osc.stop(now + 1.3);
      }
      return;
    }

    if (kind === 'serve-plate') {
      // Soft realistic ceramic/glass placement clink when a meal or drink arrives at the table
      for (const [freq, gainVal, dur] of [[1180, 0.08, 0.14], [2120, 0.045, 0.11]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gainVal, now + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(env);
        env.connect(this.sfxBus);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
      return;
    }

    if (kind === 'register') {
      for (const [freq, gainVal, dur] of [[1568, 0.16, 0.55], [3136, 0.07, 0.35]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gainVal, now + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(env);
        env.connect(this.sfxBus);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      }
      return;
    }

    if (kind === 'stop-bell') {
      // Classic Carris Lisbon bus STOP request bell chime (bright metallic ding-dong)
      for (const [delay, freq] of [[0, 1174.66], [0.14, 880.0]]) {
        const t = now + delay;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        const harmonic = ctx.createOscillator();
        harmonic.type = 'triangle';
        harmonic.frequency.setValueAtTime(freq * 2, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.18, t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        const hGain = ctx.createGain();
        hGain.gain.value = 0.25;
        osc.connect(env);
        harmonic.connect(hGain);
        hGain.connect(env);
        env.connect(this.sfxBus);
        osc.start(t);
        harmonic.start(t);
        osc.stop(t + 0.46);
        harmonic.stop(t + 0.46);
      }
      return;
    }

    if (kind === 'tram-bell') {
      for (const delay of [0, 0.18]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(988, now + delay);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now + delay);
        env.gain.linearRampToValueAtTime(0.14, now + delay + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.24);
        osc.connect(env);
        env.connect(this.sfxBus);
        osc.start(now + delay);
        osc.stop(now + delay + 0.28);
      }
      return;
    }

    if (kind === 'metro-door-chime') {
      // Authentic Lisbon Metro rapid 3-pulse door-closing warning chime + pneumatic sliding-door hiss
      for (const [idx, freq] of [880.0, 698.46, 880.0].entries()) {
        const t = now + idx * 0.11;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.14, t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(env);
        env.connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.21);
      }
      if (this.noiseBuffer) {
        const hissT = now + 0.34;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1450;
        bp.Q.value = 1.6;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, hissT);
        env.gain.linearRampToValueAtTime(0.07, hissT + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, hissT + 0.26);
        src.connect(bp);
        bp.connect(env);
        env.connect(this.sfxBus);
        src.start(hissT);
        src.stop(hissT + 0.28);
      }
      return;
    }

    if (kind === 'metro-chime') {
      for (const [idx, freq] of [783.99, 659.25, 523.25].entries()) {
        const t = now + idx * 0.14;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.11, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
        osc.connect(env);
        env.connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.4);
      }
      return;
    }

    if (kind === 'miradouro-strum') {
      // Bright Portuguese 12-string acoustic guitar arpeggio flourish at a sunlit Miradouro
      for (const [idx, freq] of [392.0, 493.88, 587.33, 783.99].entries()) {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        const harmonic = ctx.createOscillator();
        harmonic.type = 'sine';
        harmonic.frequency.setValueAtTime(freq * 2, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.13, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        const hGain = ctx.createGain();
        hGain.gain.value = 0.28;
        osc.connect(env);
        harmonic.connect(hGain);
        hGain.connect(env);
        env.connect(this.sfxBus);
        osc.start(t);
        harmonic.start(t);
        osc.stop(t + 0.6);
        harmonic.stop(t + 0.6);
      }
      return;
    }

    if (kind === 'cafe-toast') {
      // Celebratory porcelain & crystal glass "Saude!" toast clink
      for (const [delay, f1, f2] of [[0, 2093.0, 2637.02], [0.11, 2349.32, 3135.96]]) {
        const t = now + delay;
        for (const freq of [f1, f2]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(0.11, t + 0.005);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
          osc.connect(env);
          env.connect(this.sfxBus);
          osc.start(t);
          osc.stop(t + 0.38);
        }
      }
      return;
    }

    if (kind === 'cathedral-bells') {
      // Solemn 1147 Se de Lisboa Romanesque bronze bell-tower hourly tolls (D3 + D4 + A4 + F5 overtones)
      for (const delay of [0, 0.48, 0.96]) {
        const t = now + delay;
        for (const [freq, gainVal, dur] of [
          [146.83, 0.14, 1.35],
          [293.66, 0.11, 1.15],
          [440.0, 0.06, 0.9],
          [698.46, 0.04, 0.7]
        ]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(gainVal, t + 0.014);
          env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(env);
          env.connect(this.sfxBus);
          osc.start(t);
          osc.stop(t + dur + 0.05);
        }
      }
      return;
    }

    if (kind === 'camera-shutter') {
      // Vintage mechanical camera shutter click-clack + soft postcard flash chime
      if (this.noiseBuffer) {
        for (const [delay, centerFreq] of [[0, 2600], [0.055, 1950]]) {
          const t = now + delay;
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = centerFreq;
          bp.Q.value = 2.0;
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(0.16, t + 0.004);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
          src.connect(bp);
          bp.connect(env);
          env.connect(this.sfxBus);
          src.start(t);
          src.stop(t + 0.055);
        }
      }
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760.0, now + 0.06);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + 0.06);
      env.gain.linearRampToValueAtTime(0.08, now + 0.07);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(env);
      env.connect(this.sfxBus);
      osc.start(now + 0.06);
      osc.stop(now + 0.35);
      return;
    }

    if (kind === 'door') {
      for (const [idx, freq] of [659.25, 880.0].entries()) {
        const t = now + idx * 0.09;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.09, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        osc.connect(env);
        env.connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.35);
      }
    }
  }

  getSpeechSynth() {
    if (this.speechSynth) return this.speechSynth;
    if (typeof window !== 'undefined' && window.speechSynthesis) return window.speechSynthesis;
    return null;
  }

  ensureSpeechAudioElement() {
    if (this.speechAudioEl) return this.speechAudioEl;
    let el = null;
    if (typeof this.speechAudioFactory === 'function') {
      el = this.speechAudioFactory();
    } else if (typeof Audio === 'function') {
      el = new Audio();
    }
    if (!el) return null;
    el.preload = 'auto';
    el.loop = false;
    try {
      el.referrerPolicy = 'no-referrer';
    } catch {
      // Ignore if read-only in mock environment
    }
    this.speechAudioEl = el;
    return el;
  }

  stopSpeechAudioElement() {
    if (!this.speechAudioEl) return;
    try {
      this.speechAudioEl.onended = null;
      this.speechAudioEl.onerror = null;
      this.speechAudioEl.pause?.();
    } catch {
      // Ignore
    }
  }

  getStrictEuropeanPortugueseVoices(synth) {
    if (!synth) return [];
    const list = synth.getVoices?.() || [];
    if (this.speechSynth) {
      // Custom/mock speechSynth injected in tests
      const exact = list.filter((v) => /^pt[-_]?PT/i.test(String(v.lang || '').trim()));
      return exact.length > 0 ? exact : list.filter((v) => /^pt/i.test(String(v.lang || '').trim()));
    }
    const livePtPt = list.filter(
      (v) =>
        /^pt[-_]PT$/i.test(String(v.lang || '').trim()) ||
        /Portuguese\s*\(\s*Portugal\s*\)|portugu[eê]s\s*\(\s*Portugal\s*\)/i.test(String(v.name || ''))
    );
    if (livePtPt.length > 0) {
      this.cachedPtPtVoices = livePtPt;
      return livePtPt;
    }
    return this.cachedPtPtVoices || [];
  }

  speakViaPortugueseAudioStream(phrase, { voiceSeed = 0, volume = 0.9, onEnd = null, staticUrl = null } = {}) {
    const el = this.ensureSpeechAudioElement();
    if (!el || typeof el.play !== 'function') return false;

    const encoded = encodeURIComponent(phrase.slice(0, 195));
    const directGooglePtUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pt-PT&q=${encoded}`;
    const canTryLocalApi =
      !staticUrl &&
      !this.serverTtsUnavailable &&
      typeof window !== 'undefined' &&
      /^https?:$/i.test(window.location?.protocol || '');
    const primaryUrl = staticUrl || (canTryLocalApi ? `./api/tts?q=${encoded}` : directGooglePtUrl);

    this.stopSpeechAudioElement();
    try {
      el.referrerPolicy = 'no-referrer';
    } catch {
      // Ignore
    }
    el.volume = this.muted ? 0 : clamp(volume, 0.1, 1.0);
    // Subtle pitch-coupled rate shift so traveler (odd seed) and shopkeeper (even seed) have distinct voices!
    const isTraveler = Math.abs(Math.round(Number(voiceSeed) || 0)) % 2 === 1;
    const rate = isTraveler ? 0.96 : 1.04;
    try {
      if ('preservesPitch' in el) el.preservesPitch = false;
      if ('mozPreservesPitch' in el) el.mozPreservesPitch = false;
      if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = false;
      el.playbackRate = rate;
    } catch {
      // Ignore
    }

    let retriedDirect = false;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      el.onended = null;
      el.onerror = null;
      if (typeof onEnd === 'function') onEnd();
    };

    el.onended = finish;
    el.onerror = () => {
      if (canTryLocalApi && !retriedDirect) {
        retriedDirect = true;
        this.serverTtsUnavailable = true;
        el.src = directGooglePtUrl;
        try {
          el.playbackRate = rate;
          const p2 = el.play();
          if (p2 && typeof p2.catch === 'function') {
            p2.catch(() => finish());
          }
          return;
        } catch {
          finish();
          return;
        }
      }
      finish();
    };

    el.src = primaryUrl;
    try {
      el.playbackRate = rate;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (canTryLocalApi && !retriedDirect) {
            el.onerror?.();
          } else {
            finish();
          }
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  isConversationActive() {
    return Boolean(this.activeConversation);
  }

  clearDialogueQueue(invokeCancel = true) {
    this.dialogueSeq += 1;
    if (this.dialogueTimer) {
      clearTimeout(this.dialogueTimer);
      this.dialogueTimer = null;
    }
    const prev = this.activeConversation;
    this.activeConversation = null;
    if (invokeCancel && typeof prev?.onCancel === 'function') {
      prev.onCancel();
    }
  }

  normalizePortugueseSpeech(rawText) {
    let s = String(rawText || '').trim();
    if (!s) return '';
    s = s
      .replace(/\bA nossa\b/gi, 'À nossa')
      .replace(/\bSaude\b/gi, 'Saúde')
      .replace(/\bOla\b/gi, 'Olá')
      .replace(/\bcafe\b/gi, 'café')
      .replace(/\bgalao\b/gi, (m) => (m[0] === 'G' ? 'Galão' : 'galão'))
      .replace(/\bcha\b/gi, (m) => (m[0] === 'C' ? 'Chá' : 'chá'))
      .replace(/\bAgua\b/gi, 'Água')
      .replace(/\bProxima\b/gi, 'Próxima')
      .replace(/\bpao\b/gi, 'pão')
      .replace(/\bpasteis\b/gi, 'pastéis')
      .replace(/\btremocos\b/gi, 'tremoços')
      .replace(/\bchourico\b/gi, 'chouriço')
      .replace(/\bamendoa\b/gi, 'amêndoa')
      .replace(/\bfeijao\b/gi, 'feijão')
      .replace(/\blimao\b/gi, 'limão')
      .replace(/\bpressao\b/gi, 'pressão')
      .replace(/\bhortela\b/gi, 'hortelã')
      .replace(/\bmaracuja\b/gi, 'maracujá')
      .replace(/\bacores\b/gi, 'Açores')
      .replace(/\bportugues\b/gi, 'português')
      .replace(/\bcortica\b/gi, 'cortiça')
      .replace(/\bceramica\b/gi, 'cerâmica')
      .replace(/\bdiario\b/gi, 'diário')
      .replace(/\bcartao\b/gi, 'cartão')
      .replace(/\bmao\b/gi, 'mão')
      .replace(/\btao\b/gi, 'tão')
      .replace(/\bestao\b/gi, 'estão')
      .replace(/\bestaladico\b/gi, 'estaladiço')
      .replace(/\bja\b/gi, 'já')
      .replace(/\bpensao\b/gi, 'pensão')
      .replace(/\bgravacao\b/gi, 'gravação')
      .replace(/\bedicoes\b/gi, 'edições')
      .replace(/\btradicao\b/gi, 'tradição')
      .replace(/\bseculos\b/gi, 'séculos')
      .replace(/\bhistoria\b/gi, 'história')
      .replace(/\bhistorica\b/gi, 'histórica')
      .replace(/\bhistorico\b/gi, 'histórico')
      .replace(/\bhistoricos\b/gi, 'históricos')
      .replace(/\bcronicas\b/gi, 'crónicas')
      .replace(/\blindissimas\b/gi, 'lindíssimas')
      .replace(/\bestacao\b/gi, 'estação')
      .replace(/\bcalcada\b/gi, 'calçada')
      .replace(/\beletrico\b/gi, 'elétrico')
      .replace(/\bmusica\b/gi, 'música')
      .replace(/\bmusico\b/gi, 'músico')
      .replace(/\breune\b/gi, 'reúne')
      .replace(/\bpecas\b/gi, 'peças')
      .replace(/\bmemorias\b/gi, 'memórias')
      .replace(/\bespecies\b/gi, 'espécies')
      .replace(/\bcientificas\b/gi, 'científicas')
      .replace(/\bexperiencias\b/gi, 'experiências')
      .replace(/\bbotanico\b/gi, 'botânico')
      .replace(/\bpolicromatica\b/gi, 'policromática')
      .replace(/\bgeometrico\b/gi, 'geométrico')
      .replace(/\bhamburguer\b/gi, 'hambúrguer')
      .replace(/\balbum\b/gi, 'álbum')
      .replace(/\bcalice\b/gi, 'cálice')
      .replace(/\blatao\b/gi, 'latão')
      .replace(/\bcolecao\b/gi, 'coleção')
      .replace(/\blucia-lima\b/gi, 'lúcia-lima')
      .replace(/\bPraca\b/g, 'Praça')
      .replace(/\bCamoes\b/g, 'Camões')
      .replace(/\bLuis\b/g, 'Luís')
      .replace(/\bNacoes\b/g, 'Nações')
      .replace(/\bSebastiao\b/g, 'Sebastião')
      .replace(/\bApolonia\b/g, 'Apolónia')
      .replace(/\bMarques\b/g, 'Marquês')
      .replace(/\bSao\b/g, 'São')
      .replace(/\bJeronimos\b/g, 'Jerónimos')
      .replace(/\bOceanario\b/gi, 'Oceanário')
      .replace(/\bBelem\b/g, 'Belém')
      .replace(/\bDao\b/g, 'Dão')
      .replace(/\ba Bras\b/gi, 'à Brás')
      .replace(/\ba Lagareiro\b/gi, 'à Lagareiro')
      .replace(/\ba Moda\b/gi, 'à Moda')
      .replace(/\bIsto e\b/gi, (m) => (m[0] === 'I' ? 'Isto é' : 'isto é'))
      .replace(/\be fascinante\b/gi, 'é fascinante')
      .replace(/\ba m[aã]o\b/gi, 'à mão')
      .replace(/\bsao lindos\b/gi, 'são lindos')
      .replace(/\bda Se\b/g, 'da Sé')
      .replace(/\brececao\b/gi, 'receção')
      .replace(/\bunico\b/gi, 'único')
      .replace(/\bconnosco\b/gi, 'connosco')
      .replace(/\ba pe\b/gi, 'a pé')
      .replace(/\bSe de Lisboa\b/g, 'Sé de Lisboa');
    return s;
  }

  /**
   * Speak a Portuguese greeting, toast, or reply out loud (European Portuguese pt-PT)
   * without rendering typed text bubbles over characters' heads.
   * Strictly uses ONLY genuine European Portuguese (pt-PT) voices or native pt-PT audio streams —
   * NEVER allows English (en-US/en-GB) OS voices to mispronounce Portuguese!
   */
  speakPortuguese(
    rawText,
    { priority = false, voiceSeed = 0, volume = 0.88, cancelExisting = true, onEnd = null } = {}
  ) {
    const phrase = this.normalizePortugueseSpeech(rawText);
    if (!phrase || this.disposed || this.muted) return false;
    if (!this.unlocked && !priority && !this.speechSynth) return false;

    const nowMs = Date.now();
    if (!priority && nowMs - this.lastAmbientSpeechAt < 6800) {
      return false;
    }

    if (priority && cancelExisting) {
      this.clearDialogueQueue();
      this.stopSpeechAudioElement();
    }

    const synth = this.getSpeechSynth();
    const ptPtVoices = this.getStrictEuropeanPortugueseVoices(synth);
    const UtterCtor =
      typeof SpeechSynthesisUtterance === 'function'
        ? SpeechSynthesisUtterance
        : function FallbackUtterance(t) {
            this.text = t;
            this.lang = 'pt-PT';
            this.rate = 1;
            this.pitch = 1;
            this.volume = 1;
          };

    const seed = Math.abs(Math.round(Number(voiceSeed) || 0));
    const pitch = clamp(0.88 + ((seed * 37) % 30) * 0.01, 0.85, 1.18);
    const rate = clamp(0.95 + ((seed * 19) % 14) * 0.008, 0.92, 1.06);

    // Priority 0 (Production & Static GitHub Pages): Bundled same-origin European Portuguese (pt-PT) MP3 clip
    // in ./assets/audio/pt/*.mp3! Guarantees native Lisbon pronunciation across Firefox, Chrome, Safari, Edge & mobile
    // with zero backend server, zero OS speech-pack dependency, and zero English voice fallback!
    const staticPtUrl = !this.speechSynth ? PT_AUDIO_MANIFEST[phrase] || null : null;
    if (staticPtUrl) {
      if (!priority && this.speechAudioEl && !this.speechAudioEl.paused) {
        return false;
      }
      const playedStatic = this.speakViaPortugueseAudioStream(phrase, {
        voiceSeed: seed,
        volume,
        onEnd,
        staticUrl: staticPtUrl
      });
      if (playedStatic) {
        if (!priority) this.lastAmbientSpeechAt = nowMs;
        this.spokenHistory.push({ text: phrase, pitch, rate, priority, engine: 'static-pt-PT', src: staticPtUrl });
        if (this.spokenHistory.length > 24) this.spokenHistory.shift();
        return true;
      }
    }

    // Tier 1: Genuine European Portuguese (pt-PT) SpeechSynthesis voice (e.g. Edge Raquel/Duarte, macOS Joana, or test mock)
    if (synth && typeof synth.speak === 'function' && (ptPtVoices.length > 0 || Boolean(this.speechSynth))) {
      try {
        if (synth.paused && typeof synth.resume === 'function') {
          synth.resume();
        }
        if (!priority && synth.speaking) return false;
        if (priority && cancelExisting && typeof synth.cancel === 'function') {
          synth.cancel();
        }
        const utter = new UtterCtor(phrase);
        utter.lang = 'pt-PT';
        utter.rate = rate;
        utter.pitch = pitch;
        utter.volume = clamp(volume, 0.1, 1.0);
        if (typeof onEnd === 'function') {
          utter.onend = onEnd;
          utter.onerror = onEnd;
        }
        if (ptPtVoices.length > 0) {
          const localPt = ptPtVoices.filter((v) => v.localService);
          const pool = localPt.length > 0 ? localPt : ptPtVoices;
          utter.voice = pool[seed % pool.length];
        }
        synth.speak(utter);
        if (!priority) this.lastAmbientSpeechAt = nowMs;
        this.spokenHistory.push({ text: phrase, pitch, rate, priority, engine: 'synth-pt-PT' });
        if (this.spokenHistory.length > 24) this.spokenHistory.shift();
        return true;
      } catch {
        // Fall through to native pt-PT audio stream
      }
    }

    // Tier 2: Genuine European Portuguese (pt-PT) MP3 audio stream (for Firefox, Chrome, Brave, Safari & GitHub Pages
    // whenever the OS/browser lacks a native pt-PT voice, preventing English SAPI5 voices from reading Portuguese!)
    if (!this.speechSynth) {
      if (!priority && this.speechAudioEl && !this.speechAudioEl.paused) {
        return false;
      }
      const streamed = this.speakViaPortugueseAudioStream(phrase, { voiceSeed: seed, volume, onEnd });
      if (streamed) {
        if (!priority) this.lastAmbientSpeechAt = nowMs;
        this.spokenHistory.push({ text: phrase, pitch, rate, priority, engine: 'audio-pt-PT' });
        if (this.spokenHistory.length > 24) this.spokenHistory.shift();
        return true;
      }
    }

    // Gentle WebAudio two-syllable vocal inflection fallback when speechSynthesis is unavailable
    if (this.ctx && this.sfxBus && this.unlocked) {
      const now = this.ctx.currentTime;
      const baseFreq = 195 * pitch;
      for (const [idx, mult] of [1.0, 1.18].entries()) {
        const t = now + idx * 0.11;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq * mult, t);
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.06, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(env);
        env.connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.16);
      }
      if (!priority) this.lastAmbientSpeechAt = nowMs;
      this.spokenHistory.push({ text: phrase, pitch, rate, priority });
      if (this.spokenHistory.length > 24) this.spokenHistory.shift();
      if (typeof onEnd === 'function') {
        this.dialogueTimer = setTimeout(onEnd, 340);
        this.dialogueTimer.unref?.();
      }
      return true;
    }
    return false;
  }

  /**
   * Speak a multi-turn Portuguese conversation out loud (e.g., Traveler -> Bartender / Shopkeeper reply)
   * without cutting off earlier turns mid-sentence.
   */
  speakConversation(turns = [], opts = {}) {
    const validTurns = (Array.isArray(turns) ? turns : []).filter((t) => t && String(t.text || '').trim());
    if (validTurns.length === 0 || this.disposed || this.muted) return false;

    this.clearDialogueQueue(false);
    this.stopSpeechAudioElement();
    const seq = this.dialogueSeq;
    this.activeConversation = {
      seq,
      onCancel: typeof opts?.onCancel === 'function' ? opts.onCancel : null
    };
    let completed = false;
    const finish = () => {
      if (completed || this.disposed || this.dialogueSeq !== seq) return;
      completed = true;
      if (this.activeConversation?.seq === seq) {
        this.activeConversation = null;
      }
      if (this.dialogueTimer) {
        clearTimeout(this.dialogueTimer);
        this.dialogueTimer = null;
      }
      if (typeof opts?.onComplete === 'function') {
        opts.onComplete();
      }
    };
    const synth = this.getSpeechSynth();
    try {
      synth?.cancel?.();
    } catch {
      // Ignore
    }

    const hasAnyStaticClip =
      !this.speechSynth &&
      validTurns.some((t) => Boolean(PT_AUDIO_MANIFEST[this.normalizePortugueseSpeech(t.text)]));
    const ptPtVoices = this.getStrictEuropeanPortugueseVoices(synth);
    const isNativePtPtBrowserSynth =
      !hasAnyStaticClip &&
      typeof window !== 'undefined' &&
      Boolean(window.speechSynthesis) &&
      synth === window.speechSynthesis &&
      ptPtVoices.length > 0;
    if (isNativePtPtBrowserSynth) {
      // Enqueue all conversation turns synchronously when genuine pt-PT voices exist in browser speechSynthesis
      let anySpoke = false;
      let totalEstMs = 0;
      for (let i = 0; i < validTurns.length; i += 1) {
        const turn = validTurns[i];
        const text = String(turn.text || '').trim();
        if (!text) continue;
        const isLast = i === validTurns.length - 1;
        totalEstMs += Math.max(950, text.length * 64) + (Number.isFinite(turn.pauseAfterMs) ? turn.pauseAfterMs : 220);
        const ok = this.speakPortuguese(text, {
          priority: true,
          voiceSeed: turn.voiceSeed ?? 0,
          volume: turn.volume ?? 0.9,
          cancelExisting: false,
          onEnd: isLast ? finish : null
        });
        if (ok) anySpoke = true;
      }
      if (anySpoke && typeof opts?.onComplete === 'function') {
        this.dialogueTimer = setTimeout(finish, totalEstMs + 900);
        this.dialogueTimer.unref?.();
      }
      return anySpoke;
    }

    const playTurn = (idx) => {
      if (this.disposed || this.muted || this.dialogueSeq !== seq || idx >= validTurns.length) {
        finish();
        return;
      }
      const turn = validTurns[idx];
      const text = String(turn.text || '').trim();
      const pauseMs = Number.isFinite(turn.pauseAfterMs) ? turn.pauseAfterMs : 220;
      const isLast = idx === validTurns.length - 1;
      let advanced = false;
      const advance = () => {
        if (advanced || this.disposed || this.muted || this.dialogueSeq !== seq) return;
        advanced = true;
        if (this.dialogueTimer) {
          clearTimeout(this.dialogueTimer);
          this.dialogueTimer = null;
        }
        if (!isLast) {
          if (pauseMs <= 0) {
            playTurn(idx + 1);
          } else {
            this.dialogueTimer = setTimeout(() => playTurn(idx + 1), pauseMs);
            this.dialogueTimer.unref?.();
          }
        } else {
          finish();
        }
      };

      const spoke = this.speakPortuguese(text, {
        priority: true,
        voiceSeed: turn.voiceSeed ?? 0,
        volume: turn.volume ?? 0.9,
        cancelExisting: false,
        onEnd: advance
      });

      if (spoke) {
        // Safety fallback timer (generous enough for full MP3 playback if onended is delayed)
        const minWait = this.speechSynth ? 950 : 5200;
        const perChar = this.speechSynth ? 64 : 110;
        const estMs = Math.max(minWait, text.length * perChar) + pauseMs;
        this.dialogueTimer = setTimeout(advance, estMs);
        this.dialogueTimer.unref?.();
      } else if (isLast) {
        finish();
      } else {
        advance();
      }
    };

    playTurn(0);
    return true;
  }

  announceNextStop(stopName, { mode = 'bus', ringBell = true } = {}) {
    const cleanStop = String(stopName || '').split(' (')[0].trim();
    if (!cleanStop) return false;
    if (this.disposed || this.muted || !this.unlocked) return false;

    if (ringBell) {
      this.playEffect(mode === 'tram' ? 'tram-bell' : 'stop-bell');
    }

    // Spoken European Portuguese onboard Carris stop announcement (never falls back to English OS voices)
    const phrase = `Proxima paragem: ${cleanStop}`;
    this.speakPortuguese(phrase, { priority: true, voiceSeed: 4, volume: 0.86 });
    return true;
  }

  dispose() {
    this.disposed = true;
    this.clearDialogueQueue(false);
    this.stopSpeechAudioElement();
    this.speechAudioEl = null;
    for (const key of ['crackleTimer', 'fadoTimer', 'folkTimer', 'cafeTimer', 'railTimer', 'organTimer']) {
      if (this[key]) {
        clearInterval(this[key]);
        this[key] = null;
      }
    }
    if (this.fadoAudioEl) {
      try {
        this.fadoAudioEl.pause?.();
      } catch {
        // Ignore
      }
      this.fadoAudioEl = null;
    }
    if (this.ctx && typeof this.ctx.close === 'function') {
      try {
        this.ctx.close();
      } catch {
        // Ignore already-closed context
      }
    }
    this.ctx = null;
    this.unlocked = false;
  }
}

