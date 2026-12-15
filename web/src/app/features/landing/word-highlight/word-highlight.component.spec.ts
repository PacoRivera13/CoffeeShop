import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { WordHighlightComponent } from './word-highlight.component';

describe('WordHighlightComponent', () => {
  async function render(text: string, accent?: string) {
    const fixture = TestBed.createComponent(WordHighlightComponent);
    fixture.componentRef.setInput('text', text);
    if (accent !== undefined) fixture.componentRef.setInput('accent', accent);
    await fixture.whenStable();
    return fixture;
  }

  it('reads as the whole sentence', async () => {
    await render('Stock is weighed in grams.', 'grams');

    await expect.element(page.getByTestId('word-highlight')).toHaveTextContent('Stock is weighed in grams.');
  });

  it('marks only the accent word, ignoring punctuation and case', async () => {
    await render('Stock is weighed in Grams, every bag.', 'grams');

    const accents = page.getByTestId('word-highlight').element().querySelectorAll('[data-accent]');
    expect(accents).toHaveLength(1);
    expect(accents[0].textContent).toBe('Grams,');
  });

  it('marks nothing without an accent', async () => {
    await render('Stock is weighed in grams.');

    expect(page.getByTestId('word-highlight').element().querySelectorAll('[data-accent]')).toHaveLength(0);
  });

  it('wraps a long sentence instead of overflowing', async () => {
    await render('Single-origin '.repeat(40));

    const host = page.getByTestId('word-highlight').element();
    expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth);
  });
});
