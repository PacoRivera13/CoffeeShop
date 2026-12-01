import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ThemeService } from '../../core/theme/theme.service';
import { navItem } from '../../layout/nav-items';

/** Icon-only theme switch; its icon and names come from NAV_ITEMS, with a tooltip for pointer users. */
@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <button
      mat-icon-button
      type="button"
      data-testid="theme-toggle"
      [attr.aria-label]="presentation().accessibleName"
      [matTooltip]="presentation().accessibleName"
      (click)="theme.toggle()"
    >
      <mat-icon aria-hidden="true" data-testid="nav-icon">{{ presentation().icon }}</mat-icon>
    </button>
  `,
})
export class ThemeToggleComponent {
  protected readonly theme = inject(ThemeService);
  private readonly item = navItem('theme');
  /** While dark is active the button offers light, and the other way round. */
  protected readonly presentation = computed(() =>
    this.theme.scheme() === 'dark' ? this.item.alternate! : this.item,
  );
}
