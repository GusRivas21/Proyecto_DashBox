<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
        $response->headers->set('X-Permitted-Cross-Domain-Policies', 'none');

        if ($request->isSecure() || $this->isBehindTrustedProxy($request)) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        }

        $csp = $this->buildCsp($request);
        $response->headers->set('Content-Security-Policy', $csp);

        return $response;
    }

    private function isBehindTrustedProxy(Request $request): bool
    {
        $forwarded = $request->header('Forwarded');
        return $request->header('X-Forwarded-Proto') === 'https'
            || $request->header('X-Forwarded-Ssl') === 'on'
            || ($forwarded !== null && str_contains($forwarded, 'proto=https'));
    }

    private function buildCsp(Request $request): string
    {
        $isLocal = app()->environment('local');
        $nonce = $request->attributes->get('csp_nonce', base64_encode(random_bytes(16)));

        // Vite dev server - configurable via VITE_DEV_SERVER_URL env var, defaults to 5174
        $viteDevUrl = env('VITE_DEV_SERVER_URL', 'http://127.0.0.1:5174');
        $viteOrigin = $isLocal ? $viteDevUrl : '';

        $directives = [
            "default-src 'self'",
            "script-src 'self'".($isLocal ? " 'unsafe-inline' 'unsafe-eval' {$viteOrigin}" : " 'nonce-{$nonce}'")." https://cdn.tailwindcss.com",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.bunny.net",
            "font-src 'self' https://fonts.gstatic.com https://fonts.bunny.net data:",
            "img-src 'self' data: https:",
            "connect-src 'self'".($isLocal ? " {$viteOrigin} ws: wss:" : ""),
            "frame-src 'none'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
        ];

        if (!$isLocal) {
            $directives[] = "script-src-attr 'none'";
        }

        return implode('; ', $directives);
    }
}