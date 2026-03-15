'use client';

import { useEffect, useState, useCallback, useRef } from 'react';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedMute = localStorage.getItem('audio_muted');
      this.isMuted = savedMute === 'true';
    }
  }

  private init() {
    if (this.ctx) return;
    
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
    this.updateGain();
  }

  private updateGain() {
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.5, this.ctx?.currentTime || 0, 0.01);
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    localStorage.setItem('audio_muted', String(muted));
    this.updateGain();
  }

  public getMute() {
    return this.isMuted;
  }

  private async resume() {
    this.init();
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  private createOscillator(freq: number, type: OscillatorType = 'sine', duration: number = 0.1) {
    if (!this.ctx || !this.masterGain) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  // --- Sound Effects ---

  public async cardDeal() {
    await this.resume();
    if (!this.ctx) return;
    // Light click: Short high-pitched sine with noise
    this.createOscillator(800, 'sine', 0.05);
  }

  public async cardPlay() {
    await this.resume();
    if (!this.ctx || !this.masterGain) return;
    
    // Swipe + Impact
    const duration = 0.2;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + duration);
    
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  public async handWin() {
    await this.resume();
    if (!this.ctx) return;
    // Short positive chord (C-E-G)
    [261.63, 329.63, 392.00].forEach((freq, i) => {
      setTimeout(() => this.createOscillator(freq, 'sine', 0.3), i * 50);
    });
  }

  public async handLose() {
    await this.resume();
    if (!this.ctx || !this.masterGain) return;
    // Descending tone
    const duration = 0.5;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(100, this.ctx.currentTime + duration);
    
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  public async serraEscape() {
    await this.resume();
    if (!this.ctx) return;
    // Short upward fanfare
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      setTimeout(() => this.createOscillator(freq, 'triangle', 0.2), i * 100);
    });
  }

  public async serraed() {
    await this.resume();
    if (!this.ctx || !this.masterGain) return;
    // Dramatic "loss" sound - dissonant & falling
    const duration = 0.8;
    const freqs = [200, 210, 220]; // Dissonant cluster
    
    freqs.forEach(freq => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
      osc.frequency.linearRampToValueAtTime(50, this.ctx!.currentTime + duration);
      gain.gain.setValueAtTime(0.1, this.ctx!.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, this.ctx!.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start();
      osc.stop(this.ctx!.currentTime + duration);
    });
  }

  public async trumpSwap() {
    await this.resume();
    if (!this.ctx) return;
    // Quick shuffle/swap sound
    this.createOscillator(300, 'square', 0.1);
    setTimeout(() => this.createOscillator(450, 'square', 0.1), 50);
  }

  public async gameWin() {
    await this.resume();
    if (!this.ctx) return;
    // Celebration: Rising arpeggio
    const chord = [523.25, 659.25, 783.99, 1046.50];
    chord.forEach((freq, i) => {
      setTimeout(() => this.createOscillator(freq, 'sine', 0.6), i * 150);
    });
  }
}

// Singleton instance for client side
const engine = typeof window !== 'undefined' ? new AudioEngine() : null;

export function useSounds() {
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (engine) {
      setIsMuted(engine.getMute());
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (engine) {
      const newState = !engine.getMute();
      engine.setMute(newState);
      setIsMuted(newState);
    }
  }, []);

  const playCardDeal = useCallback(() => engine?.cardDeal(), []);
  const playCardPlay = useCallback(() => engine?.cardPlay(), []);
  const playHandWin = useCallback(() => engine?.handWin(), []);
  const playHandLose = useCallback(() => engine?.handLose(), []);
  const playSerraEscape = useCallback(() => engine?.serraEscape(), []);
  const playSerraed = useCallback(() => engine?.serraed(), []);
  const playTrumpSwap = useCallback(() => engine?.trumpSwap(), []);
  const playGameWin = useCallback(() => engine?.gameWin(), []);

  return {
    isMuted,
    toggleMute,
    playCardDeal,
    playCardPlay,
    playHandWin,
    playHandLose,
    playSerraEscape,
    playSerraed,
    playTrumpSwap,
    playGameWin,
  };
}
