'use client';

import { MonitorPlay, Search, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function WhereToWatch({ title, year, imdbId, isTv = false, onAvailabilityLoaded }: { title: string, year: string, imdbId: string, isTv?: boolean, onAvailabilityLoaded?: (hasStreaming: boolean) => void }) {
    const [country, setCountry] = useState('US');
    const [platforms, setPlatforms] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'stream' | 'rent' | 'buy'>('stream');

    const justWatchUrl = `https://www.justwatch.com/${country.toLowerCase()}/search?q=${encodeURIComponent(title)}`;

    const getPlatformIcon = (name: string) => {
        const n = name.toLowerCase();
        let domain = '';

        if (n.includes('netflix')) domain = 'netflix.com';
        else if (n.includes('prime') || n.includes('amazon')) domain = 'primevideo.com';
        else if (n.includes('disney')) domain = 'disneyplus.com';
        else if (n.includes('hulu')) domain = 'hulu.com';
        else if (n.includes('max') || n.includes('hbo')) domain = 'max.com';
        else if (n.includes('apple')) domain = 'tv.apple.com';
        else if (n.includes('peacock')) domain = 'peacocktv.com';
        else if (n.includes('paramount')) domain = 'paramountplus.com';
        else if (n.includes('hotstar')) domain = 'hotstar.com';
        else if (n.includes('jio')) domain = 'jiocinema.com';
        else if (n.includes('zee5')) domain = 'zee5.com';
        else if (n.includes('sony')) domain = 'sonyliv.com';
        else if (n.includes('google')) domain = 'play.google.com';
        else if (n.includes('youtube')) domain = 'youtube.com';
        else if (n.includes('itunes')) domain = 'apple.com';

        if (domain) {
            return (
                <div className="w-full h-full flex items-center justify-center relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={`https://cdn.brandfetch.io/${domain}/w/400/h/400?c=1icon`}
                        alt={name}
                        className="w-full h-full object-contain rounded-lg relative z-10"
                        onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                            const fallback = (e.target as HTMLImageElement).nextElementSibling;
                            if (fallback) fallback.classList.remove('hidden');
                        }}
                    />
                    <div className="absolute inset-0 hidden flex items-center justify-center font-black text-[10px] text-[#E8FF00] uppercase bg-black/40 rounded">
                        {name.slice(0, 3)}
                    </div>
                </div>
            );
        }

        return <span className="text-xs font-bold">{name[0]}</span>;
    };

    useEffect(() => {
        const init = async () => {
            setLoading(true);
            try {
                let targetCountry = localStorage.getItem('cultpop_user_country') || 'US';
                if (!localStorage.getItem('cultpop_user_country')) {
                    try {
                        const geoRes = await fetch('https://ipapi.co/json/');
                        const geoData = await geoRes.json();
                        if (geoData.country_code) {
                            targetCountry = geoData.country_code;
                        }
                    } catch (e) {
                        // Quietly fallback to US
                    }
                }
                setCountry(targetCountry);

                const { scraperService } = await import('@/lib/services/scraper');
                const data = await scraperService.getAvailability(imdbId, title, year, country || targetCountry, isTv);
                const hasStrm = data.platforms && data.platforms.length > 0;
                setPlatforms(data.platforms || []);
                onAvailabilityLoaded?.(hasStrm);
            } catch (e) {
                console.error(e);
                onAvailabilityLoaded?.(false);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [title, year, imdbId, country, isTv, onAvailabilityLoaded]);

    useEffect(() => {
        const handleStorage = () => {
            const saved = localStorage.getItem('cultpop_user_country');
            if (saved) setCountry(saved);
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    const filteredPlatforms = platforms.filter(p => {
        if (activeTab === 'stream') return p.type === 'stream' || !p.type;
        return p.type === activeTab;
    });

    const countries = [
        { code: 'US', name: '🇺🇸 United States' },
        { code: 'IN', name: '🇮🇳 India' },
        { code: 'GB', name: '🇬🇧 United Kingdom' },
        { code: 'CA', name: '🇨🇦 Canada' },
        { code: 'AU', name: '🇦🇺 Australia' },
        { code: 'DE', name: '🇩🇪 Germany' },
        { code: 'FR', name: '🇫🇷 France' },
        { code: 'ES', name: '🇪🇸 Spain' },
        { code: 'IT', name: '🇮🇹 Italy' },
        { code: 'BR', name: '🇧🇷 Brazil' },
        { code: 'JP', name: '🇯🇵 Japan' },
    ];

    const releaseYear = year ? parseInt(year) : null;
    const currentYear = new Date().getFullYear();
    const isRecentRelease = releaseYear ? (currentYear - releaseYear <= 1) : false;

    return (
        <div className="bg-[#181818] rounded-xl p-4 sm:p-5 border border-white/5 space-y-5 shadow-xl relative overflow-hidden group">
            <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5 flex-shrink-0">
                    <MonitorPlay className="w-4 h-4 text-[#E8FF00]" />
                    <span>Where to Watch</span>
                </h3>
                <div className="relative flex-shrink-0">
                    <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="bg-[#222222] border border-white/10 rounded-md px-2.5 py-1 text-xs font-medium text-gray-200 outline-none cursor-pointer hover:border-[#E8FF00]/50 transition-colors appearance-none pr-7 max-w-[130px] truncate"
                    >
                        {countries.map((c) => (
                            <option key={c.code} value={c.code} className="bg-[#181818] text-white">
                                {c.name}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
            </div>

            {/* Tabs (Only show if streaming options are available) */}
            {platforms.length > 0 && (
                <div className="flex p-1 bg-black/40 rounded-lg relative z-10">
                    {(['stream', 'rent', 'buy'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                                activeTab === tab
                                    ? 'bg-white text-black shadow'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            )}

            <div className="relative z-10 min-h-[80px] flex flex-col justify-center">
                {loading ? (
                    <div className="grid grid-cols-3 gap-2">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-14 bg-white/5 rounded animate-pulse" />
                        ))}
                    </div>
                ) : platforms.length > 0 ? (
                    filteredPlatforms.length > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                            {filteredPlatforms.map((p) => (
                                <a
                                    key={p.name}
                                    href={p.url || justWatchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group/item flex flex-col items-center justify-center p-2 rounded bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all gap-1.5"
                                >
                                    <div className="w-8 h-8 rounded flex items-center justify-center shadow-lg transform group-hover/item:scale-105 transition-transform overflow-hidden bg-black/20 relative">
                                        {p.icon && p.icon.startsWith('http') ? (
                                            <>
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={p.icon}
                                                    alt={p.name}
                                                    className="w-full h-full object-contain rounded relative z-10"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                        (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                                <div className="absolute inset-0 hidden bg-black/20">
                                                    {getPlatformIcon(p.name)}
                                                </div>
                                            </>
                                        ) : (
                                            getPlatformIcon(p.name)
                                        )}
                                    </div>
                                    <span className="text-[9px] font-medium text-gray-400 group-hover/item:text-white transition-colors text-center line-clamp-1">{p.name}</span>
                                </a>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center text-gray-500 text-[11px] py-4">
                            <p>No {activeTab} options found.</p>
                            <a href={justWatchUrl} target="_blank" className="text-[#E8FF00] hover:underline mt-1">Check JustWatch</a>
                        </div>
                    )
                ) : (
                    <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-lg p-3.5 text-center space-y-2.5">
                        <span className="text-[10px] font-bold text-[#E8FF00] uppercase tracking-wider block">
                            {isTv
                                ? '📺 Not Available Here'
                                : isRecentRelease
                                    ? '🎟️ In Theaters / Coming Soon'
                                    : '📀 No Streaming Options Available'}
                        </span>
                        <p className="text-[10px] text-gray-400 leading-normal">
                            {isTv
                                ? 'This show may not be available in your region. Check JustWatch for updates.'
                                : isRecentRelease
                                    ? 'This movie is currently in theaters or releasing soon. Book tickets directly:'
                                    : 'No streaming options found in your region for this film. Check back later.'}
                        </p>
                        
                        {!isTv && isRecentRelease && (
                            country === 'IN' ? (
                                <div className="flex flex-col gap-2 pt-1">
                                    {/* BookMyShow Button */}
                                    <a
                                        href={`https://www.google.com/search?btnI=1&q=${encodeURIComponent('site:in.bookmyshow.com/explore/movies ' + title)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group/bms flex items-center justify-between p-3 rounded-lg bg-[#1E1416] border border-[#EC1F26]/30 hover:border-[#EC1F26] hover:bg-[#EC1F26]/10 transition-all duration-300 shadow-md cursor-pointer"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-6 h-6 rounded-md bg-[#EC1F26] flex items-center justify-center font-black text-white text-[10px] shadow">
                                                bms
                                            </div>
                                            <div className="text-left">
                                                <span className="text-xs font-bold text-white block group-hover/bms:text-[#EC1F26] transition-colors leading-tight">BookMyShow</span>
                                                <span className="text-[9px] text-gray-400 block">Buy Movie Tickets</span>
                                            </div>
                                        </div>
                                        <span className="text-xs text-gray-400 group-hover/bms:text-[#EC1F26] group-hover/bms:translate-x-0.5 transition-all">↗</span>
                                    </a>
                                    
                                    {/* District by Zomato Button */}
                                    <a
                                        href={`https://www.district.in/movies`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group/dist flex items-center justify-between p-3 rounded-lg bg-[#181324] border border-[#8B5CF6]/30 hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/10 transition-all duration-300 shadow-md cursor-pointer"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] flex items-center justify-center font-black text-white text-[9px] shadow uppercase tracking-tighter">
                                                dist
                                            </div>
                                            <div className="text-left">
                                                <span className="text-xs font-bold text-white block group-hover/dist:text-[#A78BFA] transition-colors leading-tight">District</span>
                                                <span className="text-[9px] text-gray-400 block">By Zomato</span>
                                            </div>
                                        </div>
                                        <span className="text-xs text-gray-400 group-hover/dist:text-[#A78BFA] group-hover/dist:translate-x-0.5 transition-all">↗</span>
                                    </a>
                                </div>
                            ) : (
                                <a
                                    href={country === 'US'
                                        ? `https://www.fandango.com/search?q=${encodeURIComponent(title)}`
                                        : `https://www.google.com/search?q=${encodeURIComponent(title + ' movie tickets near me')}`
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full justify-center inline-flex items-center gap-1.5 py-2.5 px-3 bg-[#E8FF00] text-black font-black text-xs uppercase rounded-md hover:bg-[#E8FF00]/90 transition-all shadow-md font-sans tracking-wider cursor-pointer"
                                >
                                    {country === 'US' ? 'Buy Tickets on Fandango ↗' : 'Find Local Movie Tickets ↗'}
                                </a>
                            )
                        )}
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between text-[10px] font-medium text-gray-500 relative z-10 pt-2 border-t border-white/5">
                <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    Live Data
                </span>
                <a href={justWatchUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors">
                    <span>powered by</span>
                    <span className="font-bold text-white text-[9px] bg-white/10 px-1.5 py-0.5 rounded">JustWatch</span>
                </a>
            </div>

            <a
                href={justWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#E8FF00] text-black hover:bg-[#E8FF00]/90 font-bold flex items-center justify-center gap-2 rounded py-2.5 text-xs transition-transform hover:scale-[1.01] relative z-10 uppercase tracking-wider"
            >
                <Search className="w-3.5 h-3.5" />
                Check Availability
            </a>
        </div>
    );
}
