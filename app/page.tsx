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
  adViews: string;
  organicViews: string;
  format: string;
  retentionPoints: number[];
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  // Default values matching user's screenshot
  const defaultVideo: VideoData = {
    id: "MXvk565PPAE",
    title: "आगमन झालं गणरायाचं | Aagaman Jhala Ganraycha - T-Series Bhakti Marathi",
    channelTitle: "T-Series Bhakti Marathi",
    channelAvatar: "/globe.svg", // Fallback, can be replaced by upload
    duration: "4:32",
    thumbnail: "https://i.ytimg.com/vi/MXvk565PPAE/mqdefault.jpg",
    impressions: "13.1M",
    adViews: "1.21M",
    organicViews: "540K",
    format: "Feed",
    retentionPoints: [100, 82, 65, 52, 38], // Curve points mapping to 0%, 25%, 50%, 75%, 100% duration
  };

  const [video, setVideo] = useState<VideoData | null>(null);
  const [showGraphDetails, setShowGraphDetails] = useState(false);

  // Editing UI states
  const [editTitle, setEditTitle] = useState(false);
  const [editImpressions, setEditImpressions] = useState(false);
  const [editAdViews, setEditAdViews] = useState(false);
  const [editOrganicViews, setEditOrganicViews] = useState(false);
  const [editChannelTitle, setEditChannelTitle] = useState(false);
  const [editDuration, setEditDuration] = useState(false);

  // Inputs for files
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Synchronize inputs on inline editing
  const titleInputRef = useRef<HTMLInputElement>(null);
  const impressionsInputRef = useRef<HTMLInputElement>(null);
  const adViewsInputRef = useRef<HTMLInputElement>(null);
  const organicViewsInputRef = useRef<HTMLInputElement>(null);
  const channelInputRef = useRef<HTMLInputElement>(null);
  const durationInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editTitle && titleInputRef.current) titleInputRef.current.focus();
  }, [editTitle]);

  useEffect(() => {
    if (editImpressions && impressionsInputRef.current) impressionsInputRef.current.focus();
  }, [editImpressions]);

  useEffect(() => {
    if (editAdViews && adViewsInputRef.current) adViewsInputRef.current.focus();
  }, [editAdViews]);

  useEffect(() => {
    if (editOrganicViews && organicViewsInputRef.current) organicViewsInputRef.current.focus();
  }, [editOrganicViews]);

  useEffect(() => {
    if (editChannelTitle && channelInputRef.current) channelInputRef.current.focus();
  }, [editChannelTitle]);

  useEffect(() => {
    if (editDuration && durationInputRef.current) durationInputRef.current.focus();
  }, [editDuration]);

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

    try {
      const res = await fetch(`/api/youtube?id=${id}`);
      const data = await res.json();

      if (data && data.items && data.items.length > 0) {
        const videoData = data.items[0];
        const snippet = videoData.snippet;
        const stats = videoData.statistics;
        const details = videoData.contentDetails;

        // Smart format views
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
          adViews: formattedViews,
          organicViews: Math.round(viewsCount * 0.35) >= 1000000
            ? (Math.round(viewsCount * 0.35) / 1000000).toFixed(2) + "M"
            : Math.round(viewsCount * 0.35 / 1000) + "K",
          format: "Feed",
          retentionPoints: [100, 78, 60, 48, 35],
        });
      } else {
        // Fallback mockup data generation if API returns empty or lacks key
        console.warn("YouTube API failed or returned empty. Using fallback mockup generator.");
        const isTSeries = id === "MXvk565PPAE";
        const fallbackTitle = id === "MXvk565PPAE" ? "आगमन झालं गणरायाचं | Aagaman Jhala Ganraycha - T-Series Bhakti Marathi" : "YouTube Video (" + id + ")";
        const fallbackChannel = id === "MXvk565PPAE" ? "T-Series Bhakti Marathi" : "Custom Channel";
        const fallbackAvatar = isTSeries ? "https://yt3.ggpht.com/ytc/AIdro_kU5yvP1Qv_Vj4H2W6XvQc2yD2U5Z0qG4P3g2W1_E2U=s240-c-k-c0x00ffffff-no-rj" : "/globe.svg";
        const fallbackDuration = id === "MXvk565PPAE" ? "4:32" : "3:45";
        const fallbackViews = id === "MXvk565PPAE" ? "1.21M" : "120K";
        const fallbackImpr = id === "MXvk565PPAE" ? "13.1M" : "1.2M";
        const fallbackOrg = id === "MXvk565PPAE" ? "540K" : "45K";

        setVideo({
          id: id,
          title: fallbackTitle,
          channelTitle: fallbackChannel,
          channelAvatar: fallbackAvatar,
          duration: fallbackDuration,
          thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
          impressions: fallbackImpr,
          adViews: fallbackViews,
          organicViews: fallbackOrg,
          format: "Feed",
          retentionPoints: [100, 82, 65, 52, 38],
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
        duration: "5:20",
        thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
        impressions: "10.0M",
        adViews: "1.00M",
        organicViews: "300K",
        format: "Feed",
        retentionPoints: [100, 75, 55, 40, 25],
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
      spacer.style.height = "10px"; // Larger gap for html2canvas
      restoreFns.push(() => { spacer.style.height = origHeight; });
    });

    // 2. Fix any residual border-bottom on kpi-value-wrapper or kpi-value-text
    const kpiWrappers = captureArea.querySelectorAll<HTMLElement>(".kpi-value-wrapper, .kpi-value-text");
    kpiWrappers.forEach((el) => {
      const origBorder = el.style.borderBottom;
      el.style.borderBottom = "none";
      restoreFns.push(() => { el.style.borderBottom = origBorder; });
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

  // Draw smooth SVG path for Audience Retention
  // width: 400, height: 160
  // X points: 0% -> 20, 25% -> 110, 50% -> 200, 75% -> 290, 100% -> 380
  // Y points: 100% -> 10, 0% -> 150
  const getSvgCoordinates = () => {
    if (!video) return [];
    const xIntervals = [20, 110, 200, 290, 380];
    const coords = video.retentionPoints.map((pct, idx) => {
      const x = xIntervals[idx];
      const y = 150 - (pct / 100) * 140; // 140 height range (from 10 to 150)
      return { x, y };
    });
    return coords;
  };

  const getSvgPath = () => {
    if (!video) return "";
    const coords = getSvgCoordinates();
    let path = `M ${coords[0].x} ${coords[0].y}`;

    // Smooth command using cubic command: M x0 y0 C c1x c1y c2x c2y x1 y1
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpX1 = curr.x + (next.x - curr.x) / 3;
      const cpY1 = curr.y;
      const cpX2 = curr.x + 2 * (next.x - curr.x) / 3;
      const cpY2 = next.y;
      path += ` C ${cpX1} ${cpY1} ${cpX2} ${cpY2} ${next.x} ${next.y}`;
    }
    return path;
  };

  const getSvgAreaPath = () => {
    if (!video) return "";
    const path = getSvgPath();
    // Close the loop to bottom right and bottom left for coloring the area
    return `${path} L 380 150 L 20 150 Z`;
  };

  const coords = getSvgCoordinates();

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
                  <div className="summary-thumb-wrapper">
                    <img
                      src={proxiedThumbnail}
                      alt="thumbnail"
                      className="summary-thumb"
                      onError={(e) => {
                        // Fallback to avoid broken image display
                        (e.target as HTMLImageElement).src = "/window.svg";
                      }}
                    />
                  </div>

                  <div className="summary-video-details">
                    <div className="summary-video-title-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", maxWidth: "340px" }}>
                      {editTitle ? (
                        <input
                          ref={titleInputRef}
                          type="text"
                          value={video.title}
                          onChange={(e) => updateVideoField("title", e.target.value)}
                          onBlur={() => setEditTitle(false)}
                          onKeyDown={(e) => { if (e.key === "Enter") setEditTitle(false); }}
                          className="inline-edit-input title-edit"
                          style={{ maxWidth: "250px" }}
                        />
                      ) : (
                        <>
                          <h2
                            className="summary-video-title"
                            onClick={() => setEditTitle(true)}
                            title="Click to edit title"
                            style={{ cursor: "pointer" }}
                          >
                            {video.title}
                          </h2>
                          <button
                            className="pencil-icon-btn"
                            onClick={() => setEditTitle(true)}
                            title="Edit title"
                            style={{ padding: "0", display: "flex", alignItems: "center", justifyContent: "center" }}
                          >
                            <svg width="18" height="20" viewBox="0 0 18 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M15.5855 6.35212L13.5 8.43759L9.5625 4.50009L11.648 2.41462C11.7534 2.30921 11.8965 2.25 12.0456 2.25C12.1947 2.25 12.3377 2.30921 12.4432 2.41462L15.5855 5.55478C15.638 5.60704 15.6796 5.66917 15.7081 5.73759C15.7365 5.806 15.7511 5.87936 15.7511 5.95345C15.7511 6.02754 15.7365 6.1009 15.7081 6.16931C15.6796 6.23773 15.638 6.29985 15.5855 6.35212Z" fill="black" />
                              <path d="M15.9827 5.15887L12.8412 2.01661C12.7367 1.91211 12.6127 1.82922 12.4762 1.77267C12.3397 1.71612 12.1934 1.68701 12.0456 1.68701C11.8978 1.68701 11.7515 1.71612 11.615 1.77267C11.4785 1.82922 11.3545 1.91211 11.25 2.01661L2.57977 10.6875C2.47485 10.7916 2.39167 10.9155 2.33506 11.0521C2.27844 11.1886 2.24953 11.335 2.25001 11.4828V14.625C2.25001 14.9234 2.36853 15.2096 2.57951 15.4205C2.79049 15.6315 3.07664 15.75 3.37501 15.75H6.51727C6.66506 15.7505 6.81147 15.7216 6.94799 15.665C7.08451 15.6084 7.20842 15.5252 7.31251 15.4203L15.9827 6.75005C16.0872 6.64558 16.1701 6.52155 16.2267 6.38504C16.2832 6.24853 16.3123 6.10222 16.3123 5.95446C16.3123 5.8067 16.2832 5.66039 16.2267 5.52388C16.1701 5.38737 16.0872 5.26334 15.9827 5.15887ZM6.51727 14.625H3.37501V11.4828L9.56251 5.29528L12.7048 8.43755L6.51727 14.625ZM13.5 7.64161L10.3577 4.50005L12.0452 2.81255L15.1875 5.95411L13.5 7.64161Z" fill="black" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="summary-video-subtext">
                      {editImpressions ? (
                        <input
                          ref={impressionsInputRef}
                          type="text"
                          value={video.impressions}
                          onChange={(e) => updateVideoField("impressions", e.target.value)}
                          onBlur={() => setEditImpressions(false)}
                          onKeyDown={(e) => { if (e.key === "Enter") setEditImpressions(false); }}
                          className="inline-edit-input"
                          style={{ width: "90px" }}
                        />
                      ) : (
                        <span
                          onClick={() => setEditImpressions(true)}
                          style={{ cursor: "pointer" }}
                          title="Click to edit impressions"
                        >
                          {video.impressions}
                        </span>
                      )}
                      <span>impressions</span>
                    </div>
                  </div>
                </div>

                {/* Vertical Separator */}
                <div className="vertical-divider"></div>

                {/* Ad Views Column */}
                <div className="kpi-column">
                  <p className="kpi-header">Ad views</p>
                  <div className="kpi-value-container">
                    {editAdViews ? (
                      <input
                        ref={adViewsInputRef}
                        type="text"
                        value={video.adViews}
                        onChange={(e) => updateVideoField("adViews", e.target.value)}
                        onBlur={() => setEditAdViews(false)}
                        onKeyDown={(e) => { if (e.key === "Enter") setEditAdViews(false); }}
                        className="inline-edit-input kpi-edit"
                      />
                    ) : (
                      <div
                        className="kpi-value-wrapper"
                        style={{
                          display: "inline-flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          cursor: "pointer"
                        }}
                        onClick={() => setEditAdViews(true)}
                        title="Click to edit Ad views"
                      >
                        <span
                          className="kpi-value-text"
                          style={{
                            display: "block",
                            fontSize: "32px",
                            fontWeight: 500,
                            color: "#202124",
                            margin: 0,
                            lineHeight: "1.1"
                          }}
                        >
                          {video.adViews}
                        </span>
                        <div style={{ height: "6px" }}></div>
                        <div className="dashed-border-element" style={{ width: "100%", borderBottom: "2.9px dashed #000", transition: "border-color 0.15s" }}></div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Vertical Separator */}
                <div className="vertical-divider"></div>

                {/* Organic Views Column */}
                <div className="kpi-column">
                  <p className="kpi-header">Organic views</p>
                  <div className="kpi-value-container">
                    {editOrganicViews ? (
                      <input
                        ref={organicViewsInputRef}
                        type="text"
                        value={video.organicViews}
                        onChange={(e) => updateVideoField("organicViews", e.target.value)}
                        onBlur={() => setEditOrganicViews(false)}
                        onKeyDown={(e) => { if (e.key === "Enter") setEditOrganicViews(false); }}
                        className="inline-edit-input kpi-edit"
                      />
                    ) : (
                      <div
                        className="kpi-value-wrapper"
                        style={{
                          display: "inline-flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          cursor: "pointer"
                        }}
                        onClick={() => setEditOrganicViews(true)}
                        title="Click to edit organic views"
                      >
                        <span
                          className="kpi-value-text"
                          style={{
                            display: "block",
                            fontSize: "32px",
                            fontWeight: 500,
                            color: "#202124",
                            margin: 0,
                            lineHeight: "1.1"
                          }}
                        >
                          {video.organicViews}
                        </span>
                        <div style={{ height: "6px" }}></div>
                        <div className="dashed-border-element" style={{ width: "100%", borderBottom: "2.9px dashed #000", transition: "border-color 0.15s" }}></div>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* CARD 2: DETAILS GRID */}
            <div className="gads-card" style={{ padding: "24px" }}>
              <div className="details-grid">

                {/* Left panel: Simulated YouTube Video Player */}
                <div style={{ paddingRight: "24px" }}>
                  <div className="player-simulator">
                    <img
                      src={proxiedThumbnail}
                      alt="player preview"
                      className="player-thumbnail"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/window.svg";
                      }}
                    />

                    {/* Play Button Overlay */}
                    <button className="youtube-play-btn" style={{ background: "none", border: "none", padding: "0", cursor: "pointer", transition: "transform 0.1s ease-in-out" }}>
                      <svg width="68" height="48" viewBox="0 0 64 60" fill="none" style={{ filter: "drop-shadow(0px 1px 3px rgba(0,0,0,0.3))" }}>
                        <path d="M63 14.87a7.9 7.9 0 0 0-5.56-5.59C52.5 8 32 8 32 8s-20.5 0-25.44 1.28A7.9 7.9 0 0 0 1 14.87C0 19.8 0 30 0 30s0 10.2 1 15.13a7.9 7.9 0 0 0 5.56 5.59C11.5 52 32 52 32 52s20.5 0 25.44-1.28A7.9 7.9 0 0 0 63 45.13C64 40.2 64 30 64 30s0-10.2-1-15.13z" fill="#FF0000" />
                        <polygon points="26 19 43 30 26 41" fill="#FFFFFF" />
                      </svg>
                    </button>

                    {/* YouTube Header Overlay */}
                    <div className="player-header" style={{ height: "68px", padding: "0 16px", gap: "12px", background: "linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, transparent 100%)" }}>
                      <div style={{ width: "48px", height: "48px", borderRadius: "50%", overflow: "hidden", border: "1px solid rgba(255,255,255,0.4)", boxShadow: "0 1px 3px rgba(0,0,0,0.4)", flexShrink: 0 }}>
                        <img
                          src={proxiedAvatar}
                          alt="logo"
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/globe.svg";
                          }}
                        />
                      </div>

                      <div style={{ fontSize: "18px", fontWeight: 400, fontFamily: "Roboto, Arial, sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flexGrow: 1, textShadow: "1px 1px 3px rgba(0,0,0,0.9)", color: "#ffffff" }}>
                        {video.title}
                      </div>

                      <div className="player-menu-btn" style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ opacity: 0.9, color: "#ffffff" }}>
                          <circle cx="12" cy="5" r="2" />
                          <circle cx="12" cy="12" r="2" />
                          <circle cx="12" cy="19" r="2" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Thin vertical divider */}
                <div style={{ width: "1px", background: "#dadce0", alignSelf: "stretch" }}></div>

                {/* Right panel: Audience Retention UI */}
                <div style={{ paddingLeft: "24px" }}>
                  <div className="retention-widget">
                    <h3 className="retention-title">Audience retention</h3>

                    {/* Format Dropdown Box (Google Material Design Style) */}
                    <div className="material-select-wrapper" style={{ position: "relative", marginBottom: "24px", width: "100%", maxWidth: "240px", height: "40px" }}>
                      <span
                        className="material-select-label"
                        style={{
                          position: "absolute",
                          left: "10px",
                          top: "-6px",
                          background: "white",
                          padding: "0 8px",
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
                          padding: "0 36px 0 12px",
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
                      <div className="material-select-arrow"></div>
                    </div>

                    {/* SVG Retention Graph */}
                    <div className="chart-container">
                      <svg className="chart-svg" viewBox="-25 0 425 170" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="chart-area-grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#1a73e8" stopOpacity="0.16" />
                            <stop offset="100%" stopColor="#1a73e8" stopOpacity="0.00" />
                          </linearGradient>
                        </defs>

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

                        {/* Shaded Area Under the Curve */}
                        {showGraphDetails && (
                          <path d={getSvgAreaPath()} fill="url(#chart-area-grad)" />
                        )}

                        {/* Curved Chart Stroke Line */}
                        {showGraphDetails && (
                          <path d={getSvgPath()} stroke="#1a73e8" strokeWidth="2.2" stroke-width="2.2" fill="none" />
                        )}

                        {/* Coordinate Marker Dots */}
                        {showGraphDetails && coords.map((c, idx) => (
                          <circle
                            key={idx}
                            cx={c.x}
                            cy={c.y}
                            r="3.5"
                            fill="#1a73e8"
                          />
                        ))}

                        {/* Timeline labels at the bottom */}
                        <text x="20" y="166" className="chart-grid-text" style={{ textAnchor: "middle" }}>0:00</text>
                        <text x="200" y="166" className="chart-grid-text" style={{ textAnchor: "middle" }}>
                          {video.duration ? `~${video.duration.split(":")[0]}:${String(Math.round(Number(video.duration.split(":")[1]) / 2)).padStart(2, "0")}` : "1:30"}
                        </text>
                        <text x="380" y="166" className="chart-grid-text" style={{ textAnchor: "middle" }}>
                          {video.duration || "3:00"}
                        </text>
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
                <span className="tweak-label">Ad Views Value</span>
                <input
                  type="text"
                  value={video.adViews}
                  onChange={(e) => updateVideoField("adViews", e.target.value)}
                  className="tweak-input"
                />
              </div>

              <div className="tweak-item">
                <span className="tweak-label">Organic Views Value</span>
                <input
                  type="text"
                  value={video.organicViews}
                  onChange={(e) => updateVideoField("organicViews", e.target.value)}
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
                <span className="tweak-label">Audience Retention Line Control Points (%)</span>
                <div style={{ display: "flex", gap: "12px", marginTop: "4px" }}>
                  {[0, 25, 50, 75, 100].map((pct, idx) => (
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

              <div className="tweak-item" style={{ gridColumn: "span 2", marginTop: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  type="checkbox"
                  id="toggle-graph-details"
                  checked={showGraphDetails}
                  onChange={(e) => setShowGraphDetails(e.target.checked)}
                  style={{ width: "18px", height: "18px", cursor: "pointer" }}
                />
                <label htmlFor="toggle-graph-details" style={{ fontSize: "14px", fontWeight: "500", color: "var(--text-primary)", cursor: "pointer" }}>
                  Show Audience Retention Graph Line & Shaded Area (Default: Hidden)
                </label>
              </div>

            </div>
          </div>
        </>
      ) : (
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