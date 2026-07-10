"use client";

import { useState, useRef, useEffect } from "react";
import html2canvas from "html2canvas";

interface VideoData {
  id: string;
  title: string;
  channelTitle: string;
  channelAvatar: string;
  duration: string;
  thumbnail: string;
  impressions: string;
  trueViewViews: string;
  earnedViews: string;
  cost: string;
  format: string;
  segment: string;
  retentionPoints: number[];
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  // Track which inline players are playing
  const [playingCard1, setPlayingCard1] = useState(false);
  const [playingCard2, setPlayingCard2] = useState(false);

  // Auto calculate impressions based on TrueView view rate
  const [autoCalcImpr, setAutoCalcImpr] = useState(false);
  const [viewRatePct, setViewRatePct] = useState(10);

  // Default values matching user's screenshot
  const defaultVideo: VideoData = {
    id: "gku_promo",
    title: "Get Your Dream Education",
    channelTitle: "Guru Kashi University - GKU Official",
    channelAvatar: "/globe.svg", // Fallback, can be replaced by upload
    duration: "02:08",
    thumbnail: "/education_thumbnail.png",
    impressions: "3.49K",
    trueViewViews: "221",
    earnedViews: "0",
    cost: "₹50.75",
    format: "Feed",
    segment: "None",
    retentionPoints: [20, 12, 8, 4], // Control points mapping to 25%, 50%, 75%, 100% duration
  };

  const [video, setVideo] = useState<VideoData | null>(null);

  // Helper functions for parsing and formatting K/M numbers
  function parseK(val: string) {
    if (!val) return 0;
    let num = parseFloat(val.replace(/,/g, ''));
    if (val.toLowerCase().includes('k')) num *= 1000;
    if (val.toLowerCase().includes('m')) num *= 1000000;
    return isNaN(num) ? 0 : num;
  }
  function formatK(num: number) {
    if (num >= 1000000) return (num / 1000000).toFixed(2).replace(/\.00$/, '') + "M";
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + "K";
    return num.toLocaleString("en-US", {maximumFractionDigits: 0});
  }

  // Auto-update Impressions if setting is enabled
  useEffect(() => {
    if (autoCalcImpr && video && viewRatePct > 0) {
      const views = parseK(video.trueViewViews);
      const newImpr = formatK(views / (viewRatePct / 100));
      if (video.impressions !== newImpr) {
        setVideo(prev => prev ? { ...prev, impressions: newImpr } : null);
      }
    }
  }, [autoCalcImpr, viewRatePct, video?.trueViewViews]);

  // Inputs for files
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Extract ID from link
  function extractVideoId(link: string) {
    try {
      const parsedUrl = new URL(link);
      if (parsedUrl.searchParams.get("v")) {
        return parsedUrl.searchParams.get("v");
      }
      if (parsedUrl.hostname === "youtu.be") {
        return parsedUrl.pathname.slice(1);
      }
      if (parsedUrl.pathname.includes("/shorts/")) {
        return parsedUrl.pathname.split("/shorts/")[1];
      }
      return null;
    } catch {
      // Fallback for simple ID pasting
      if (link.length === 11 && !link.includes("/")) {
        return link;
      }
      return null;
    }
  }

  // Format Duration from YouTube API (ISO 8601)
  function formatDuration(duration: string) {
    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
    if (!match) return "3:00";

    const hours = match[1] ? match[1].replace("H", "") : "";
    const minutes = match[2] ? match[2].replace("M", "") : "0";
    const seconds = match[3] ? match[3].replace("S", "") : "0";

    const formattedSecs = seconds.padStart(2, "0");

    if (hours) {
      return `${hours}:${minutes.padStart(2, "0")}:${formattedSecs}`;
    }
    return `${minutes}:${formattedSecs}`;
  }

  // Analyze Video API Call
  async function analyzeVideo() {
    if (!url) {
      alert("Please paste a YouTube link or video ID");
      return;
    }

    const id = extractVideoId(url);
    if (!id) {
      alert("Could not extract a valid YouTube video ID from the input");
      return;
    }

    setLoading(true);
    setPlayingCard1(false);
    setPlayingCard2(false);

    try {
      const res = await fetch(`/api/youtube?id=${id}`);
      const data = await res.json();

      if (data && data.items && data.items.length > 0) {
        const videoData = data.items[0];
        const snippet = videoData.snippet;
        const stats = videoData.statistics;
        const details = videoData.contentDetails;

        // Smart format views (TrueView views)
        const viewsCount = Number(stats?.viewCount || 0);
        let formattedViews = viewsCount.toLocaleString("en-US");
        if (viewsCount >= 1000000) {
          formattedViews = (viewsCount / 1000000).toFixed(2) + "M";
        } else if (viewsCount >= 1000) {
          formattedViews = Math.round(viewsCount / 1000) + "K";
        }

        // Smart format impressions (e.g. 10x views as standard benchmark)
        const estImpr = viewsCount * 11;
        let formattedImpr = estImpr.toLocaleString("en-US");
        if (estImpr >= 1000000) {
          formattedImpr = (estImpr / 1000000).toFixed(1) + "M";
        } else if (estImpr >= 1000) {
          formattedImpr = Math.round(estImpr / 1000) + "K";
        }

        const isTSeries = snippet.channelTitle.toLowerCase().includes("t-series") || id === "MXvk565PPAE";
        const channelAvatarUrl = videoData.channelAvatar ||
          (isTSeries ? "https://yt3.ggpht.com/ytc/AIdro_kU5yvP1Qv_Vj4H2W6XvQc2yD2U5Z0qG4P3g2W1_E2U=s240-c-k-c0x00ffffff-no-rj" : "/globe.svg");

        setVideo({
          id: id,
          title: snippet.title,
          channelTitle: snippet.channelTitle,
          channelAvatar: channelAvatarUrl,
          duration: formatDuration(details.duration),
          thumbnail: snippet.thumbnails.medium?.url || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
          impressions: formattedImpr,
          trueViewViews: formattedViews,
          earnedViews: "0",
          cost: "₹50.75",
          format: "Feed",
          segment: "None",
          retentionPoints: [20, 12, 8, 4],
        });
      } else {
        // Fallback mockup data generation if API returns empty or lacks key
        console.warn("YouTube API failed or returned empty. Using fallback mockup generator.");
        const isTSeries = id === "MXvk565PPAE";
        const fallbackTitle = id === "MXvk565PPAE" ? "Get Your Dream Education" : "YouTube Video (" + id + ")";
        const fallbackChannel = id === "MXvk565PPAE" ? "Guru Kashi University - GKU Official" : "Custom Channel";
        const fallbackAvatar = isTSeries ? "https://yt3.ggpht.com/ytc/AIdro_kU5yvP1Qv_Vj4H2W6XvQc2yD2U5Z0qG4P3g2W1_E2U=s240-c-k-c0x00ffffff-no-rj" : "/globe.svg";
        const fallbackDuration = id === "MXvk565PPAE" ? "02:08" : "3:45";
        const fallbackViews = id === "MXvk565PPAE" ? "221" : "120K";
        const fallbackImpr = id === "MXvk565PPAE" ? "3.49K" : "1.2M";
        const fallbackOrg = id === "MXvk565PPAE" ? "0" : "45K";

        setVideo({
          id: id,
          title: fallbackTitle,
          channelTitle: fallbackChannel,
          channelAvatar: fallbackAvatar,
          duration: fallbackDuration,
          thumbnail: isTSeries ? "/education_thumbnail.png" : `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
          impressions: fallbackImpr,
          trueViewViews: fallbackViews,
          earnedViews: fallbackOrg,
          cost: "₹50.75",
          format: "Feed",
          segment: "None",
          retentionPoints: [20, 12, 8, 4],
        });
      }
    } catch (err) {
      console.error("Error analyzing video:", err);
      // Fallback mockup data generation on exception
      setVideo({
        id: id,
        title: "Custom YouTube Video",
        channelTitle: "Channel Name",
        channelAvatar: "/globe.svg",
        duration: "02:08",
        thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
        impressions: "3.49K",
        trueViewViews: "221",
        earnedViews: "0",
        cost: "₹50.75",
        format: "Feed",
        segment: "None",
        retentionPoints: [20, 12, 8, 4],
      });
    } finally {
      setLoading(false);
    }
  }

  // Handle local file uploads (converts to Base64 to bypass CORS in html2canvas)
  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setVideo(prev => prev ? {
            ...prev,
            thumbnail: uploadEvent.target!.result as string
          } : null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setVideo(prev => prev ? {
            ...prev,
            channelAvatar: uploadEvent.target!.result as string
          } : null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Update specific fields from tweaking panel
  const updateVideoField = (field: keyof VideoData, value: any) => {
    setVideo(prev => prev ? {
      ...prev,
      [field]: value
    } : null);
  };

  const updateRetentionPoint = (index: number, val: number) => {
    if (!video) return;
    const newPoints = [...video.retentionPoints];
    newPoints[index] = Math.min(100, Math.max(0, val));
    setVideo(prev => prev ? {
      ...prev,
      retentionPoints: newPoints
    } : null);
  };

  // Clean title for file name
  const getCleanFileName = () => {
    if (!video) return "youtube-campaign";
    return video.title
      .replace(/[\\/:*?"<>|]/g, "")
      .replace(/\s+/g, "-")
      .substring(0, 40);
  };

  // Capture and download PNG
  async function downloadScreenshot() {
    const captureArea = document.getElementById("capture-area");
    if (!captureArea) return;

    // === PRE-CAPTURE DOM FIXES ===
    // html2canvas has rendering bugs with padding, borders, absolute positioning.
    // We fix the DOM directly before capture, then restore after.
    const restoreFns: (() => void)[] = [];

    // 1. Fix KPI dashed borders: increase spacer height to guarantee gap
    const spacerDivs = captureArea.querySelectorAll<HTMLElement>(".kpi-value-wrapper > div:nth-child(2)");
    spacerDivs.forEach((spacer) => {
      const origHeight = spacer.style.height;
      spacer.style.height = "16px"; // Larger gap for html2canvas
      restoreFns.push(() => { spacer.style.height = origHeight; });
    });

    // 3. Fix Format select box for html2canvas:
    //    html2canvas draws borders ON TOP of backgrounds, so the label's white
    //    background can't "break" the border. Instead, we physically split the
    //    top border into two segments with a gap where the label sits.
    const selectWrappers = captureArea.querySelectorAll<HTMLElement>(".material-select-wrapper");
    selectWrappers.forEach((wrapper) => {
      const label = wrapper.querySelector<HTMLElement>(".material-select-label");
      const display = wrapper.querySelector<HTMLElement>(".material-select-display");
      if (!label || !display) return;

      // Measure label position and width
      const labelLeft = 10; // matches left: 10px
      const labelWidth = label.offsetWidth + 4; // small gap on each side

      // Save originals
      const origBorderTop = display.style.borderTop;
      const origBorder = display.style.border;

      // Remove full border, set individual sides
      display.style.border = "none";
      display.style.borderLeft = "1px solid #dadce0";
      display.style.borderRight = "1px solid #dadce0";
      display.style.borderBottom = "1px solid #dadce0";

      // Create left top border segment (from left edge to label start)
      const leftSeg = document.createElement("div");
      leftSeg.style.cssText = `position:absolute;top:0;left:0;width:${labelLeft - 2}px;height:1px;background:#dadce0;z-index:5;`;

      // Create right top border segment (from label end to right edge)
      const rightStart = labelLeft + labelWidth;
      const rightSeg = document.createElement("div");
      rightSeg.style.cssText = `position:absolute;top:0;left:${rightStart}px;right:0;height:1px;background:#dadce0;z-index:5;`;

      wrapper.appendChild(leftSeg);
      wrapper.appendChild(rightSeg);

      // Also shift label up for html2canvas
      const origLabelTop = label.style.top;
      label.style.top = "-12px";

      restoreFns.push(() => {
        display.style.border = origBorder || "";
        display.style.borderLeft = "";
        display.style.borderRight = "";
        display.style.borderBottom = "";
        display.style.borderTop = origBorderTop || "";
        label.style.top = origLabelTop;
        leftSeg.remove();
        rightSeg.remove();
      });
    });



    try {
      const canvas = await html2canvas(captureArea, {
        scale: 3, // High quality scale
        backgroundColor: "#f1f3f4", // Matches Google Ads grey workspace background
        useCORS: true,
        allowTaint: true,
        logging: false
      });

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `Google-Ads-Campaign-${getCleanFileName()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      alert("Failed to capture screenshot. If images are blank, try uploading local images to avoid CORS restrictions.");
      console.error(err);
    } finally {
      // === RESTORE DOM ===
      restoreFns.forEach((fn) => fn());
    }
  }

  const proxiedThumbnail = video ? (video.thumbnail.startsWith("data:") || video.thumbnail.startsWith("/") ? video.thumbnail : `/api/proxy?url=${encodeURIComponent(video.thumbnail)}`) : "";
  const proxiedAvatar = video ? (video.channelAvatar.startsWith("data:") || video.channelAvatar.startsWith("/") ? video.channelAvatar : (video.channelAvatar ? `/api/proxy?url=${encodeURIComponent(video.channelAvatar)}` : "/globe.svg")) : "/globe.svg";

  return (
    <main style={{ minHeight: "100vh", padding: "10px 0" }}>
      <style>{`
        .kpi-value, .kpi-value-text, .kpi-value-wrapper {
          border-bottom: none !important;
        }
      `}</style>
      {/* Control Panel (NOT Captured) */}
      <div className="control-panel">
        <h1 className="control-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
            <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
          </svg>
          Google Ads YouTube Video Campaign Screenshot Creator
        </h1>

        <div className="search-container">
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="Paste YouTube Link or Video ID (e.g. https://www.youtube.com/watch?v=MXvk565PPAE)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="search-input"
              onKeyDown={(e) => { if (e.key === "Enter") analyzeVideo(); }}
            />
            {url && (
              <button className="clear-btn" onClick={() => setUrl("")}>✕</button>
            )}
          </div>

          <button className="primary-btn" onClick={analyzeVideo} disabled={loading}>
            {loading ? "Analyzing..." : "Load YouTube Video"}
          </button>

          <button className="secondary-btn" onClick={downloadScreenshot} disabled={!video}>
            📸 Download Campaign Screenshot
          </button>
        </div>
      </div>

      {video ? (
        <>
          {/* Captured Section (Targeted by html2canvas) */}
          <div id="capture-area" className="capture-container">

            {/* CARD 1: KPI SUMMARY CARD */}
            <div className="gads-card">
              <div className="summary-layout">

                {/* Video Info Section */}
                <div className="summary-video-info">
                  <div
                    className="summary-thumb-wrapper"
                    style={{ cursor: playingCard1 ? "default" : "pointer" }}
                    onClick={() => !playingCard1 && setPlayingCard1(true)}
                  >
                    {playingCard1 ? (
                      <iframe
                        src={`https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0`}
                        title={video.title}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="summary-thumb"
                        style={{ display: "block" }}
                      />
                    ) : (
                      <img
                        src={proxiedThumbnail}
                        alt="thumbnail"
                        className="summary-thumb"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/window.svg";
                        }}
                      />
                    )}
                  </div>

                  <div className="summary-video-details">
                    <h2 className="summary-video-title">
                      {video.title}
                    </h2>
                    <div className="summary-video-subtext">
                      {video.duration} · {video.channelTitle}
                    </div>
                  </div>
                </div>

                {/* Vertical Separator */}
                <div className="vertical-divider"></div>

                {/* Impressions Column */}
                <div className="kpi-column">
                  <p className="kpi-header">Impressions</p>
                  <div className="kpi-value-container">
                    <div className="kpi-value-wrapper">
                      <span className="kpi-value-text">{video.impressions}</span>
                      <div style={{ height: "8px" }}></div>
                      <div style={{ width: "100%", borderBottom: "2.5px dashed transparent" }}></div>
                    </div>
                  </div>
                </div>

                {/* TrueView views Column */}
                <div className="kpi-column">
                  <p className="kpi-header">TrueView views</p>
                  <div className="kpi-value-container">
                    <div className="kpi-value-wrapper">
                      <span className="kpi-value-text">{video.trueViewViews}</span>
                      <div style={{ height: "8px" }}></div>
                      <div style={{ width: "100%", borderBottom: "2.5px dashed #000" }}></div>
                    </div>
                  </div>
                </div>

                {/* Earned views Column */}
                <div className="kpi-column">
                  <p className="kpi-header">Earned views</p>
                  <div className="kpi-value-container">
                    <div className="kpi-value-wrapper">
                      <span className="kpi-value-text">{video.earnedViews}</span>
                      <div style={{ height: "8px" }}></div>
                      <div style={{ width: "100%", borderBottom: "2.5px dashed #000" }}></div>
                    </div>
                  </div>
                </div>

                {/* Cost Column */}
                <div className="kpi-column">
                  <p className="kpi-header">Cost</p>
                  <div className="kpi-value-container">
                    <div className="kpi-value-wrapper">
                      <span className="kpi-value-text">{video.cost}</span>
                      <div style={{ height: "8px" }}></div>
                      <div style={{ width: "100%", borderBottom: "2.5px dashed transparent" }}></div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* CARD 2: DETAILS GRID */}
            <div className="gads-card" style={{ padding: "24px" }}>
              {/* Audience Retention Header */}
              <div className="retention-card-header" style={{ display: "flex", alignItems: "center", marginBottom: "20px" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f6368" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "8px" }}>
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                  <polyline points="17 6 23 6 23 12"></polyline>
                </svg>
                <h3 className="retention-title" style={{ fontSize: "16px", fontWeight: "500", color: "#202124", margin: 0 }}>
                  Audience retention
                </h3>
              </div>

              <div className="details-grid">

                {/* Left panel: Simulated YouTube Video Player */}
                <div style={{ paddingRight: "24px" }}>
                  <div
                    className="player-simulator"
                    style={{ position: "relative", width: "320px", height: "180px", backgroundColor: "#000", borderRadius: "4px", overflow: "hidden", border: "1px solid #dadce0", cursor: playingCard2 ? "default" : "pointer" }}
                    onClick={() => !playingCard2 && setPlayingCard2(true)}
                  >
                    {playingCard2 ? (
                      <iframe
                        src={`https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0`}
                        title={video.title}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        style={{ display: "block", width: "100%", height: "100%" }}
                      />
                    ) : (
                      <img
                        src={proxiedThumbnail}
                        alt="player preview"
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/retention_video_preview.png";
                        }}
                      />
                    )}
                  </div>
                </div>

                {/* Thin vertical divider */}
                <div style={{ width: "1px", background: "#dadce0", alignSelf: "stretch" }}></div>

                {/* Right panel: Audience Retention UI */}
                <div style={{ paddingLeft: "24px" }}>
                  <div className="retention-widget">

                    {/* Select Dropdown Row (Google Material Design Style) */}
                    <div style={{ display: "flex", gap: "16px", marginBottom: "24px" }}>
                      {/* Format Selector */}
                      <div className="material-select-wrapper" style={{ position: "relative", width: "120px", height: "40px" }}>
                        <span
                          className="material-select-label"
                          style={{
                            position: "absolute",
                            left: "10px",
                            top: "-6px",
                            background: "white",
                            padding: "0 6px",
                            fontSize: "11px",
                            height: "12px",
                            lineHeight: "12px",
                            fontFamily: "Arial, sans-serif",
                            color: "#5f6368",
                            pointerEvents: "none",
                            zIndex: 2
                          }}
                        >
                          Format
                        </span>
                        <select
                          value={video.format}
                          onChange={(e) => updateVideoField("format", e.target.value)}
                          className="material-select"
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            height: "100%",
                            opacity: 0,
                            cursor: "pointer",
                            zIndex: 3,
                            outline: "none"
                          }}
                          data-html2canvas-ignore="true"
                        >
                          <option value="Feed">Feed</option>
                          <option value="In-stream">In-stream</option>
                          <option value="Shorts">Shorts</option>
                          <option value="Search">Search</option>
                        </select>
                        <div
                          className="material-select-display"
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            height: "100%",
                            boxSizing: "border-box",
                            padding: "0 32px 0 12px",
                            border: "1px solid #dadce0",
                            borderRadius: "4px",
                            fontSize: "14px",
                            color: "#202124",
                            background: "white",
                            display: "flex",
                            alignItems: "center",
                            pointerEvents: "none",
                            zIndex: 1
                          }}
                        >
                          {video.format}
                        </div>
                        <div className="material-select-arrow" style={{ right: "12px" }}></div>
                      </div>

                      {/* Segment Selector (Disabled style matching screenshot) */}
                      <div className="material-select-wrapper" style={{ position: "relative", width: "120px", height: "40px", opacity: 0.6 }}>
                        <span
                          className="material-select-label"
                          style={{
                            position: "absolute",
                            left: "10px",
                            top: "-6px",
                            background: "white",
                            padding: "0 6px",
                            fontSize: "11px",
                            height: "12px",
                            lineHeight: "12px",
                            fontFamily: "Arial, sans-serif",
                            color: "#b0b0b0",
                            pointerEvents: "none",
                            zIndex: 2
                          }}
                        >
                          Segment
                        </span>
                        <select
                          disabled
                          value={video.segment || "None"}
                          className="material-select"
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            height: "100%",
                            opacity: 0,
                            cursor: "default",
                            zIndex: 3,
                            outline: "none"
                          }}
                          data-html2canvas-ignore="true"
                        >
                          <option value="None">None</option>
                        </select>
                        <div
                          className="material-select-display"
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            height: "100%",
                            boxSizing: "border-box",
                            padding: "0 32px 0 12px",
                            border: "1px solid #e0e0e0",
                            borderRadius: "4px",
                            fontSize: "14px",
                            color: "#9aa0a6",
                            background: "white",
                            display: "flex",
                            alignItems: "center",
                            pointerEvents: "none",
                            zIndex: 1
                          }}
                        >
                          {video.segment || "None"}
                        </div>
                        <div className="material-select-arrow" style={{ right: "12px", borderTopColor: "#b0b0b0" }}></div>
                      </div>
                    </div>

                    {/* SVG Retention Graph - Bar Chart */}
                    <div className="chart-container">
                      <svg className="chart-svg" viewBox="-25 0 425 170" preserveAspectRatio="none">
                        {/* Horizontal Grid Lines & Y-axis labels */}
                        {[100, 80, 60, 40, 20, 0].map((pct) => {
                          const y = 150 - (pct / 100) * 140;
                          return (
                            <g key={pct}>
                              <line x1="20" y1={y} x2="380" y2={y} className="chart-grid-line" />
                              <text x="14" y={y + 4} className="chart-grid-text">
                                {pct}%
                              </text>
                            </g>
                          );
                        })}

                        {/* Four Blue Bars for 25%, 50%, 75%, 100% */}
                        {video.retentionPoints.map((pct, idx) => {
                          const xCenters = [65, 155, 245, 335];
                          const x = xCenters[idx];
                          const height = (pct / 100) * 140;
                          const y = 150 - height;
                          return (
                            <g key={idx}>
                              <rect
                                x={x - 25}
                                y={y}
                                width={50}
                                height={height}
                                fill="#2b95ff"
                                rx="2"
                              />
                              <text x={x} y="166" className="chart-grid-text" style={{ textAnchor: "middle" }}>
                                {["25%", "50%", "75%", "100%"][idx]}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* Editing & Tweak panel (NOT Captured - helper for user to modify values easily) */}
          <div className="tweaks-panel">
            <h2 style={{ fontSize: "15px", fontWeight: "500", marginTop: "0", marginBottom: "16px" }}>
              ⚙️ Dashboard Tweak Controls (Helper controls to adjust values for screenshot)
            </h2>

            <div className="tweaks-grid">

              <div className="tweak-item">
                <span className="tweak-label">Video Title</span>
                <input
                  type="text"
                  value={video.title}
                  onChange={(e) => updateVideoField("title", e.target.value)}
                  className="tweak-input"
                />
              </div>

              <div className="tweak-item">
                <span className="tweak-label">Channel Title</span>
                <input
                  type="text"
                  value={video.channelTitle}
                  onChange={(e) => updateVideoField("channelTitle", e.target.value)}
                  className="tweak-input"
                />
              </div>

              <div className="tweak-item">
                <span className="tweak-label">Duration (MM:SS)</span>
                <input
                  type="text"
                  value={video.duration}
                  onChange={(e) => updateVideoField("duration", e.target.value)}
                  className="tweak-input"
                />
              </div>

              <div className="tweak-item" style={{ gridColumn: "span 2", background: "#f8f9fa", padding: "12px", borderRadius: "8px", border: "1px solid #dadce0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                  <input 
                    type="checkbox" 
                    id="auto-calc"
                    checked={autoCalcImpr}
                    onChange={(e) => setAutoCalcImpr(e.target.checked)}
                    style={{ width: "16px", height: "16px", cursor: "pointer" }}
                  />
                  <label htmlFor="auto-calc" className="tweak-label" style={{ margin: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                    Auto-calculate Impressions from TrueView views
                  </label>
                </div>
                {autoCalcImpr && (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginLeft: "28px" }}>
                    <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>View Rate %:</span>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={viewRatePct}
                      onChange={(e) => setViewRatePct(Number(e.target.value) || 10)}
                      className="tweak-input"
                      style={{ width: "80px" }}
                    />
                  </div>
                )}
              </div>

              <div className="tweak-item">
                <span className="tweak-label">Impressions Value</span>
                <input
                  type="text"
                  value={video.impressions}
                  onChange={(e) => updateVideoField("impressions", e.target.value)}
                  className="tweak-input"
                />
              </div>

              <div className="tweak-item">
                <span className="tweak-label">TrueView Views Value</span>
                <input
                  type="text"
                  value={video.trueViewViews}
                  onChange={(e) => updateVideoField("trueViewViews", e.target.value)}
                  className="tweak-input"
                />
              </div>

              <div className="tweak-item">
                <span className="tweak-label">Earned Views Value</span>
                <input
                  type="text"
                  value={video.earnedViews}
                  onChange={(e) => updateVideoField("earnedViews", e.target.value)}
                  className="tweak-input"
                />
              </div>

              <div className="tweak-item">
                <span className="tweak-label">Cost Value</span>
                <input
                  type="text"
                  value={video.cost}
                  onChange={(e) => updateVideoField("cost", e.target.value)}
                  className="tweak-input"
                />
              </div>

              {/* Local files upload (solves CORS issues on export) */}
              <div className="tweak-item">
                <span className="tweak-label">Upload Custom Video Thumbnail (resolves CORS blank page)</span>
                <input
                  type="file"
                  accept="image/*"
                  ref={thumbnailInputRef}
                  onChange={handleThumbnailUpload}
                  className="hidden"
                />
                <button
                  className="secondary-btn"
                  onClick={() => thumbnailInputRef.current?.click()}
                  style={{ padding: "8px 12px", fontSize: "12px" }}
                >
                  Upload Thumbnail Image
                </button>
              </div>

              <div className="tweak-item">
                <span className="tweak-label">Upload Channel Logo Avatar</span>
                <input
                  type="file"
                  accept="image/*"
                  ref={avatarInputRef}
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  className="secondary-btn"
                  onClick={() => avatarInputRef.current?.click()}
                  style={{ padding: "8px 12px", fontSize: "12px" }}
                >
                  Upload Channel Avatar
                </button>
              </div>

              {/* Retention Chart sliders */}
              <div className="tweak-item" style={{ gridColumn: "span 2" }}>
                <span className="tweak-label">Audience Retention Bar Control Points (%)</span>
                <div style={{ display: "flex", gap: "12px", marginTop: "4px" }}>
                  {[25, 50, 75, 100].map((pct, idx) => (
                    <div key={pct} style={{ display: "flex", flexDirection: "column", alignItems: "center", flexGrow: 1 }}>
                      <span style={{ fontSize: "10px", color: "var(--text-secondary)" }}>{pct}% duration</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={video.retentionPoints[idx]}
                        onChange={(e) => updateRetentionPoint(idx, Number(e.target.value))}
                        style={{ width: "100%" }}
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={video.retentionPoints[idx]}
                        onChange={(e) => updateRetentionPoint(idx, Number(e.target.value))}
                        style={{ width: "50px", textAlign: "center", fontSize: "11px", marginTop: "4px", padding: "2px", border: "1px solid var(--google-border-color)", borderRadius: "3px" }}
                      />
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </>
      ) : null}



      {!video && (
        <div style={{ maxWidth: "1100px", margin: "40px auto", textAlign: "center", padding: "60px 40px", background: "white", borderRadius: "8px", border: "1px solid var(--google-border-color)", boxShadow: "0 1px 2px 0 rgba(60,64,67,0.3)" }}>
          <p style={{ color: "var(--text-secondary)", fontSize: "16px", marginBottom: "24px" }}>
            Paste a YouTube video link or ID above and click "Load YouTube Video" to generate your campaign dashboard, or click "Load Demo Preset" to test with sample data.
          </p>
          <button className="primary-btn" onClick={() => setVideo(defaultVideo)}>
            Load Demo Preset
          </button>
        </div>
      )}
    </main>
  );
}