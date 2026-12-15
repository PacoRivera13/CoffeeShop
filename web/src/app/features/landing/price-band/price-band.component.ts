import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { photoSrc, photoSrcset, SACKS } from '../landing-photos';

/** The landing page's brand band: the price promise (frozen order prices, PDF invoice, stock back on cancel). */
@Component({
  selector: 'app-price-band',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  templateUrl: './price-band.component.html',
  styleUrl: './price-band.component.scss',
})
export class PriceBandComponent {
  protected readonly photo = SACKS;
  protected readonly src = photoSrc(SACKS);
  protected readonly srcset = photoSrcset(SACKS);
}
