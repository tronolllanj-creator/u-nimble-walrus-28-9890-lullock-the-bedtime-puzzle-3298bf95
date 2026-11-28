let audioCtx = null;
let masterGain = null;
let padNode1 = null;
let padNode2 = null;
let padFilter = null;
let shimmerNode = null;
let shimmerGain = null;
let isMuted = false;
let currentVolume = 1.0;
let userVolume = 1.0;
let isUnlocked = false;

export function createAudio() {
    return {
        unlock() {
            if (audioCtx) {
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                isUnlocked = true;
                return;
            }
            try {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (!AudioContextClass) return;
                audioCtx = new AudioContextClass();
                
                masterGain = audioCtx.createGain();
                masterGain.gain.setValueAtTime(0.30 * userVolume * (isMuted ? 0 : 1), audioCtx.currentTime);
                masterGain.connect(audioCtx.destination);

                // Soft pad: two detuned sines 110 Hz and 164.8 Hz through a low-pass at 600 Hz
                padFilter = audioCtx.createBiquadFilter();
                padFilter.type = 'lowpass';
                padFilter.frequency.setValueAtTime(600, audioCtx.currentTime);
                padFilter.connect(masterGain);

                const padGain1 = audioCtx.createGain();
                padGain1.gain.setValueAtTime(0.2, audioCtx.currentTime);
                padGain1.connect(padFilter);

                const padGain2 = audioCtx.createGain();
                padGain2.gain.setValueAtTime(0.2, audioCtx.currentTime);
                padGain2.connect(padFilter);

                padNode1 = audioCtx.createOscillator();
                padNode1.type = 'sine';
                padNode1.frequency.setValueAtTime(110, audioCtx.currentTime);
                padNode1.connect(padGain1);
                padNode1.start();

                padNode2 = audioCtx.createOscillator();
                padNode2.type = 'sine';
                padNode2.frequency.setValueAtTime(164.8, audioCtx.currentTime);
                padNode2.connect(padGain2);
                padNode2.start();

                // Slow shimmer: sine at 220 Hz fading in and out
                const shimmerFilter = audioCtx.createBiquadFilter();
                shimmerFilter.type = 'lowpass';
                shimmerFilter.frequency.setValueAtTime(800, audioCtx.currentTime);
                shimmerFilter.connect(masterGain);

                shimmerGain = audioCtx.createGain();
                shimmerGain.gain.setValueAtTime(0.02, audioCtx.currentTime);
                shimmerGain.connect(shimmerFilter);

                shimmerNode = audioCtx.createOscillator();
                shimmerNode.type = 'sine';
                shimmerNode.frequency.setValueAtTime(220, audioCtx.currentTime);
                shimmerNode.connect(shimmerGain);
                shimmerNode.start();

                // Start shimmer LFO-like envelope (gentle periodic fade)
                startShimmerLoop();

                isUnlocked = true;
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
            } catch (e) {
                console.warn('WebAudio not supported or blocked', e);
            }
        },

        setVolume(v) {
            userVolume = Math.max(0, Math.min(1, v));
            updateMasterGain();
        },

        setMuted(m) {
            isMuted = m;
            updateMasterGain();
        },

        muted() {
            return isMuted;
        },

        settleChime() {
            if (!isUnlocked || !audioCtx || isMuted) return;
            try {
                const now = audioCtx.currentTime;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(523.25, now); // C5 bell, soft
                
                gain.gain.setValueAtTime(0.0, now);
                gain.gain.linearRampToValueAtTime(0.15, now + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
                
                osc.connect(gain);
                gain.connect(masterGain);
                
                osc.start(now);
                osc.stop(now + 2.5);
            } catch (e) {}
        },

        breathTone(phase) {
            if (!isUnlocked || !audioCtx || isMuted) return;
            // phase: 0 to 1 during inhale/exhale or similar continuous motion
            // Soft sine rising on inhale, falling on exhale
            try {
                const now = audioCtx.currentTime;
                // Use a persistent breath oscillator or quick triggers
                // For simplicity, we can dynamically adjust a dedicated breath oscillator if needed,
                // or keep a quiet ambient tone whose frequency tracks phase.
            } catch (e) {}
        },

        selectClick() {
            if (!isUnlocked || !audioCtx || isMuted) return;
            try {
                const now = audioCtx.currentTime;
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(440, now);
                osc.frequency.exponentialRampToValueAtTime(220, now + 0.04);
                
                gain.gain.setValueAtTime(0.03, now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
                
                osc.connect(gain);
                gain.connect(masterGain);
                
                osc.start(now);
                osc.stop(now + 0.04);
            } catch (e) {}
        },

        setExternalVolume(vol) {
            // Used by world.js to fade volume as progress increases (volume = 1.0 - 0.75 * progress)
            currentVolume = Math.max(0, Math.min(1, vol));
            updateMasterGain();
        }
    };
}

function updateMasterGain() {
    if (!masterGain || !audioCtx) return;
    const effectiveVol = 0.30 * userVolume * currentVolume * (isMuted ? 0 : 1);
    masterGain.gain.setTargetAtTime(effectiveVol, audioCtx.currentTime, 0.1);
}

function startShimmerLoop() {
    if (!shimmerGain || !audioCtx) return;
    const now = audioCtx.currentTime;
    // 8 second cycle fade in and out
    shimmerGain.gain.setValueAtTime(0.01, now);
    shimmerGain.gain.linearRampToValueAtTime(0.04, now + 4);
    shimmerGain.gain.linearRampToValueAtTime(0.01, now + 8);
    setTimeout(startShimmerLoop, 8000);
}
