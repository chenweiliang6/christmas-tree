import React, { useEffect, useRef, useState } from 'react';

// 背景音乐（Every Summertime - Chalerese Cabusas & NIKI & Jacob Ray）
const MUSIC_URL = `${import.meta.env.BASE_URL}music/every-summertime.mp3`;
const MUSIC_VOLUME = 0.7;

// 自动播放被拦截后，监听整页任意元素上的首次交互
// 捕获阶段监听，保证在用户手势回调内同步调用 play()，iOS Safari 才允许播放
const UNLOCK_EVENTS: (keyof WindowEventMap)[] = ['pointerdown', 'touchstart', 'mousedown', 'touchend', 'click', 'keydown'];

/**
 * 背景音乐：
 * 1. 页面加载后先尝试自动播放（桌面浏览器已授权 / 高媒体参与度时可直接成功）
 * 2. 若被浏览器自动播放策略（如 iOS Safari）拦截，则监听整页任意元素上的首次点击/触摸/按键，在其回调中同步 play()
 * 3. 页面右下角提供一个开关按钮，可随时暂停 / 继续
 */
const BackgroundMusic: React.FC = () => {
    const audioRef = useRef<HTMLAudioElement>(null);
    // enabledRef 供全局解锁监听读取最新开关状态，避免闭包拿到旧值
    const enabledRef = useRef(true);
    const [enabled, setEnabled] = useState(true);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.volume = MUSIC_VOLUME;

        let disposed = false;
        let listening = false;

        const removeListeners = () => {
            if (!listening) return;
            listening = false;
            UNLOCK_EVENTS.forEach((evt) => window.removeEventListener(evt, onFirstInteraction, true));
        };

        const onFirstInteraction = (e: Event) => {
            if (disposed || !enabledRef.current) return;
            // 音乐开关按钮自己会同步 play/pause，跳过它，避免首次点按钮时刚播放就被 toggle 暂停
            const target = e.target as Element | null;
            if (target?.closest?.('[data-music-toggle]')) return;
            // 必须在手势回调中同步调用，不能等 Promise / 定时器
            const result = audio.play();
            if (result) {
                result.then(removeListeners).catch(() => {
                    // 仍然失败则保留监听，等用户下一次交互
                });
            } else {
                removeListeners();
            }
        };

        // 1) 先尝试自动播放
        const autoPlay = audio.play();
        if (autoPlay) {
            autoPlay.catch(() => {
                if (disposed) return;
                // 2) 被自动播放策略拦截：监听全局任意元素的首次交互
                listening = true;
                UNLOCK_EVENTS.forEach((evt) =>
                    window.addEventListener(evt, onFirstInteraction, { capture: true, passive: true })
                );
            });
        }

        return () => {
            disposed = true;
            removeListeners();
        };
    }, []);

    const toggle = () => {
        const audio = audioRef.current;
        if (!audio) return;
        // play() 会同步把 paused 置为 false，直接用 paused 判断可避免与全局解锁监听互相干扰
        if (audio.paused) {
            enabledRef.current = true;
            setEnabled(true);
            audio.play().catch(() => {});
        } else {
            enabledRef.current = false;
            setEnabled(false);
            audio.pause();
        }
    };

    return (
        <>
            <audio
                ref={audioRef}
                src={MUSIC_URL}
                loop
                preload="auto"
                playsInline
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
            />

            {/* 自动播放被拦截时的提示：点任意位置即可开始播放 */}
            {enabled && !playing && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none cinzel tracking-widest text-xs md:text-sm text-amber-100/90 bg-black/40 backdrop-blur-sm px-4 py-2 rounded-full border border-amber-300/40 shadow-[0_0_20px_rgba(255,215,0,0.25)] animate-pulse whitespace-nowrap">
                    🎵 轻触屏幕任意位置，开启背景音乐
                </div>
            )}

            {/* 音乐开关 */}
            <button
                type="button"
                data-music-toggle
                onClick={toggle}
                aria-label={playing ? '关闭音乐' : '开启音乐'}
                className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-40 cursor-pointer cinzel tracking-widest text-xs md:text-sm px-3 py-2 md:px-4 rounded-full border border-pink-300/60 text-pink-100 bg-black/40 backdrop-blur-sm shadow-[0_0_20px_rgba(244,114,182,0.25)] hover:bg-pink-300/15 hover:border-pink-200 transition-colors whitespace-nowrap"
            >
                {playing ? '🔊 关闭音乐' : '🔇 开启音乐'}
            </button>
        </>
    );
};

export default BackgroundMusic;
