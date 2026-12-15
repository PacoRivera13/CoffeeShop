import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The landing page's one scroll moment: a statement that rests at half ink and turns to full ink word by word as it
 * crosses the middle of the screen (a CSS scroll-driven animation, so no script and nothing for the CSP). The accent
 * word ends in the primary color. Browsers without scroll timelines, and reduced motion, show it in full ink at once.
 * The sentence stays one string; it is only split into spans for the animation.
 */
@Component({
  selector: 'app-word-highlight',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'data-testid': 'word-highlight' },
  template: `
    <p class="statement" [style.--n]="words().length">
      @for (word of words(); track $index) {
        <span class="word" [class.accent]="word.accent" [style.--i]="$index" [attr.data-accent]="word.accent || null">{{
          word.text
        }}</span>{{ ' ' }}
      }
    </p>
  `,
  styles: `
    :host {
      display: block;
    }
    .statement {
      margin: 0;
      max-width: 22ch;
      font-family: var(--mat-sys-display-large-font);
      font-size: clamp(2.25rem, 1.4rem + 3.4vw, 4rem);
      line-height: 1.08;
      letter-spacing: -0.025em;
      color: var(--mat-sys-on-surface);
      view-timeline: --statement block;
    }
    .accent {
      color: var(--mat-sys-primary);
    }
    @supports (animation-timeline: view()) {
      @media (prefers-reduced-motion: no-preference) {
        .word {
          color: color-mix(in srgb, var(--mat-sys-on-surface) 48%, var(--mat-sys-surface));
          animation: ink linear both;
          animation-timeline: --statement;
          animation-range: cover calc(25% + var(--i) / var(--n) * 30%) cover calc(28% + var(--i) / var(--n) * 30%);
        }
        .accent {
          animation-name: ink-accent;
        }
      }
    }
    @keyframes ink {
      to {
        color: var(--mat-sys-on-surface);
      }
    }
    @keyframes ink-accent {
      to {
        color: var(--mat-sys-primary);
      }
    }
  `,
})
export class WordHighlightComponent {
  /** The whole sentence, as written. */
  readonly text = input.required<string>();
  /** One word of the sentence (punctuation ignored) that ends in the accent color. */
  readonly accent = input<string>();

  protected readonly words = computed(() => {
    const accent = this.accent()?.toLowerCase();
    return this.text()
      .split(/\s+/)
      .filter(Boolean)
      .map((text) => ({ text, accent: accent !== undefined && text.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase() === accent }));
  });
}
