import { Routes } from '@angular/router';

/** Builds an unsigned JWT with the given payload; the front-end never checks signatures. */
export function fakeJwt(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

/** Empty routes so components under test can navigate without loading real pages. */
export const testRoutes: Routes = [{ path: '**', children: [] }];
