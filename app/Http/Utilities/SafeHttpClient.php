<?php

namespace App\Http\Utilities;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;

class SafeHttpClient
{
    protected array $allowedHosts = [];
    protected array $allowedSchemes = ['https'];
    protected int $timeout = 10;
    protected bool $verifySsl = true;

    public function __construct(array $allowedHosts = [], array $config = [])
    {
        $this->allowedHosts = array_map('strtolower', $allowedHosts);
        
        if (isset($config['allowed_schemes'])) {
            $this->allowedSchemes = $config['allowed_schemes'];
        }
        if (isset($config['timeout'])) {
            $this->timeout = $config['timeout'];
        }
        if (isset($config['verify_ssl'])) {
            $this->verifySsl = $config['verify_ssl'];
        }
    }

    public function get(string $url, array $params = [], array $headers = []): \Illuminate\Http\Client\Response
    {
        $this->validateUrl($url);
        return $this->makeRequest('GET', $url, $params, $headers);
    }

    public function post(string $url, array $data = [], array $headers = []): \Illuminate\Http\Client\Response
    {
        $this->validateUrl($url);
        return $this->makeRequest('POST', $url, $data, $headers);
    }

    public function put(string $url, array $data = [], array $headers = []): \Illuminate\Http\Client\Response
    {
        $this->validateUrl($url);
        return $this->makeRequest('PUT', $url, $data, $headers);
    }

    public function delete(string $url, array $params = [], array $headers = []): \Illuminate\Http\Client\Response
    {
        $this->validateUrl($url);
        return $this->makeRequest('DELETE', $url, $params, $headers);
    }

    protected function makeRequest(string $method, string $url, array $data, array $headers): \Illuminate\Http\Client\Response
    {
        $client = Http::timeout($this->timeout);
        
        if (!$this->verifySsl) {
            $client = $client->withoutVerifying();
        }

        foreach ($headers as $key => $value) {
            $client = $client->withHeaders([$key => $value]);
        }

        return match (strtoupper($method)) {
            'GET' => $client->get($url, $data),
            'POST' => $client->post($url, $data),
            'PUT' => $client->put($url, $data),
            'DELETE' => $client->delete($url, $data),
            default => throw new InvalidArgumentException("Método HTTP no soportado: {$method}"),
        };
    }

    protected function validateUrl(string $url): void
    {
        $parsed = parse_url($url);

        if (!$parsed || !isset($parsed['host'])) {
            throw new InvalidArgumentException('URL inválida: ' . $url);
        }

        $scheme = strtolower($parsed['scheme'] ?? '');
        $host = strtolower($parsed['host']);

        if (!in_array($scheme, $this->allowedSchemes, true)) {
            $this->logSecurityEvent('invalid_scheme', $url, "Esquema no permitido: {$scheme}");
            throw new InvalidArgumentException("Esquema no permitido: {$scheme}. Permitidos: " . implode(', ', $this->allowedSchemes));
        }

        if (!empty($this->allowedHosts) && !in_array($host, $this->allowedHosts, true)) {
            $this->logSecurityEvent('host_not_allowed', $url, "Host no permitido: {$host}");
            throw new InvalidArgumentException("Host no permitido: {$host}");
        }

        if ($this->isPrivateIp($host)) {
            $this->logSecurityEvent('private_ip_blocked', $url, "Intento de acceso a IP privada: {$host}");
            throw new InvalidArgumentException('Acceso a IPs privadas no permitido');
        }

        if ($this->isLocalhost($host)) {
            $this->logSecurityEvent('localhost_blocked', $url, "Intento de acceso a localhost: {$host}");
            throw new InvalidArgumentException('Acceso a localhost no permitido');
        }
    }

    protected function isPrivateIp(string $host): bool
    {
        $ip = filter_var($host, FILTER_VALIDATE_IP);
        if ($ip === false) {
            return false;
        }

        $long = ip2long($ip);
        if ($long === false) {
            return false;
        }

        return ($long >= ip2long('10.0.0.0') && $long <= ip2long('10.255.255.255')) ||
               ($long >= ip2long('172.16.0.0') && $long <= ip2long('172.31.255.255')) ||
               ($long >= ip2long('192.168.0.0') && $long <= ip2long('192.168.255.255')) ||
               ($long >= ip2long('169.254.0.0') && $long <= ip2long('169.254.255.255')) ||
               ($long >= ip2long('127.0.0.0') && $long <= ip2long('127.255.255.255'));
    }

    protected function isLocalhost(string $host): bool
    {
        return in_array(strtolower($host), ['localhost', 'localhost.localdomain', 'local'], true);
    }

    protected function logSecurityEvent(string $event, string $url, string $details): void
    {
        Log::channel('security')->warning("SSRF Protection: {$event}", [
            'event' => $event,
            'url' => $url,
            'details' => $details,
            'ip' => request()->ip(),
            'user_id' => auth()->id(),
        ]);
    }

    public function addAllowedHost(string $host): self
    {
        $this->allowedHosts[] = strtolower($host);
        return $this;
    }

    public function removeAllowedHost(string $host): self
    {
        $this->allowedHosts = array_filter($this->allowedHosts, fn ($h) => $h !== strtolower($host));
        return $this;
    }
}