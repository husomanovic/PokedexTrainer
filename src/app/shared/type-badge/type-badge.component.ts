import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { typeColor } from '../../core/utils/type-colors.util';

/**
 * Colored type badge for tables and chips.
 */
@Component({
  selector: 'app-type-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [style.background]="color()">{{ label() }}</span>`,
  styles: [
    `
      .badge {
        display: inline-block;
        padding: 0.12rem 0.45rem;
        border-radius: 999px;
        font-size: 0.7rem;
        color: #fff;
        text-transform: capitalize;
        margin-right: 0.2rem;
      }
    `,
  ],
})
export class TypeBadgeComponent {
  readonly label = input.required<string>();

  /**
   * Resolves background color from type name.
   *
   * @returns Hex color for the badge
   */
  color(): string {
    return typeColor(this.label());
  }
}
