import { isIP } from 'node:net';
import type { IncomingMessage } from 'node:http';

export const AUTH_CLIENT_IP_HEADER = 'x-auth-client-ip';

/** Overwrite any client-supplied value before Better Auth sees the request. */
export function setAuthClientIp(request: IncomingMessage, trustProxy: boolean): void {
  const forwarded = request.headers['x-real-ip'];
  const address = trustProxy && typeof forwarded === 'string' && isIP(forwarded)
    ? forwarded
    : request.socket.remoteAddress;
  delete request.headers[AUTH_CLIENT_IP_HEADER];
  if (address && isIP(address)) request.headers[AUTH_CLIENT_IP_HEADER] = address;
}
