import { NextResponse } from "next/server";

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const imageUrl = searchParams.get("url");

    if (!imageUrl) {
        return new Response("Missing url parameter", { status: 400 });
    }

    try {
        const res = await fetch(imageUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
        });
        
        if (!res.ok) {
            console.error(`Proxy fetch failed for ${imageUrl}: ${res.status} ${res.statusText}`);
            return new Response(`Failed to fetch image: ${res.status}`, { status: res.status });
        }

        const blob = await res.blob();
        const headers = new Headers();
        headers.set("Content-Type", res.headers.get("Content-Type") || "image/jpeg");
        headers.set("Access-Control-Allow-Origin", "*");
        
        return new NextResponse(blob, { headers });
    } catch (e) {
        console.error("CORS Proxy error for url:", imageUrl, e);
        return new Response("Error fetching image", { status: 500 });
    }
}
