import { TestBed } from '@angular/core/testing';
import { Logo } from './logo';

describe('Logo', () => {
  it('shows the GiftNest name', () => {
    const fixture = TestBed.createComponent(Logo);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent?.replace(/\s/g, '')).toBe('GiftNest');
  });
});
