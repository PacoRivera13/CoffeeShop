import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { HERO, photoSrc, photoSrcset } from '../landing-photos';

/**
 * The landing page's first screen: one rounded photo frame filling the screen below the toolbar, with the headline,
 * the facts and the two actions on an inverse box. It enters once on load (and rests under reduced motion).
 */
@Component({
  selector: 'app-landing-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, RouterLink],
  templateUrl: './landing-hero.component.html',
  styleUrl: './landing-hero.component.scss',
})
export class LandingHeroComponent {
  protected readonly photo = HERO;
  protected readonly src = photoSrc(HERO);
  protected readonly srcset = photoSrcset(HERO);
}
