import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog/catalog.service';
import { LandingHeroComponent } from '../../features/landing/landing-hero/landing-hero.component';
import { PriceBandComponent } from '../../features/landing/price-band/price-band.component';
import { WordHighlightComponent } from '../../features/landing/word-highlight/word-highlight.component';
import { CountryFlagComponent } from '../../shared/country-flag/country-flag.component';
import {
  GREEN_BEANS,
  GROUND,
  LANDING_PHOTOS,
  LandingPhoto,
  PLANTATION,
  photoSrc,
  photoSrcset,
  WHOLE_BEANS,
} from '../../features/landing/landing-photos';

/**
 * Public landing page, built to docs/brand: a photo hero in one frame, the origins on sale (live from GET /products),
 * one scroll statement, the two grinds, the price promise on the brand band and a closing call to the shop.
 */
@Component({
  selector: 'app-landing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountryFlagComponent, LandingHeroComponent, MatButtonModule, MatIconModule, MatProgressSpinnerModule, PriceBandComponent, RouterLink, WordHighlightComponent],
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.scss',
})
export class LandingPageComponent {
  private readonly catalog = inject(CatalogService);

  protected readonly products = rxResource({ stream: () => this.catalog.products() });
  protected readonly origins = computed(() => (this.products.hasValue() ? this.products.value() : []));

  protected readonly photos = { plantation: PLANTATION, greenBeans: GREEN_BEANS, wholeBeans: WHOLE_BEANS, ground: GROUND };
  protected readonly credits = LANDING_PHOTOS;
  protected readonly src = photoSrc;
  protected readonly srcset = photoSrcset;

  protected readonly statement =
    'Stock is weighed in grams, so one 1 kg bag and two 500 g bags take the same beans off the shelf.';

  protected trackPhoto(photo: LandingPhoto): string {
    return photo.id;
  }
}
