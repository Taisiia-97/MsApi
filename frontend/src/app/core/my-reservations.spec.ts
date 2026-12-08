import { loadMyReservations, saveMyReservations } from './my-reservations';

describe('my reservations', () => {
  afterEach(() => localStorage.clear());

  it('keeps cancel codes per share link', () => {
    saveMyReservations('abc', { i1: 'code1' });

    expect(loadMyReservations('abc')).toEqual({ i1: 'code1' });
    expect(loadMyReservations('other')).toEqual({});
  });

  it('removes the entry when nothing is left', () => {
    saveMyReservations('abc', { i1: 'code1' });
    saveMyReservations('abc', {});

    expect(localStorage.getItem('msapi.reservations.abc')).toBeNull();
  });

  it('ignores broken data', () => {
    localStorage.setItem('msapi.reservations.abc', 'not json');

    expect(loadMyReservations('abc')).toEqual({});
  });
});
