import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem, navItem } from '../nav-items';

/** Expanded screens: the admin pages behind one "Admin" menu. Loaded lazily, only for admins. */
@Component({
  selector: 'app-admin-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatMenuModule, RouterLink, RouterLinkActive],
  template: `
    <button
      mat-button
      type="button"
      data-testid="admin-menu-button"
      [class.active]="active()"
      [matMenuTriggerFor]="menu"
    >
      <mat-icon aria-hidden="true" data-testid="nav-icon">{{ admin.icon }}</mat-icon>
      {{ admin.label }}
      <mat-icon iconPositionEnd aria-hidden="true">expand_more</mat-icon>
    </button>
    <mat-menu #menu="matMenu" [aria-label]="admin.label">
      @for (item of items(); track item.id) {
        <a
          mat-menu-item
          data-testid="admin-menu-link"
          [routerLink]="item.route"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
        >
          <mat-icon aria-hidden="true" data-testid="nav-icon">{{ item.icon }}</mat-icon>
          <span>{{ item.label }}</span>
        </a>
      }
    </mat-menu>
  `,
  styles: `
    /* Same active marking as the shell's inline links: container color, an underline and a filled icon. */
    button.active {
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
      box-shadow: inset 0 -3px 0 var(--mat-sys-primary);
    }
    .active mat-icon {
      font-variation-settings: 'FILL' 1;
    }
    a.active {
      font-weight: 600;
    }
  `,
})
export class AdminMenuComponent {
  readonly items = input.required<readonly NavItem[]>();
  /** True on an admin page; the shell marks the trigger like an active link. */
  readonly active = input(false);
  protected readonly admin = navItem('admin');
}
