import { Component, computed, input } from '@angular/core';
import { EnergyLevel, Species } from '../../core/models/pet-paradise.models';

@Component({
  selector: 'app-pet-avatar',
  standalone: true,
  template: `
    <span
      class="pet-avatar"
      [class.lg]="size() === 'lg'"
      [class.adopted]="adopted()"
      [class.energy-high]="energy() === 'HIGH'"
      [class.energy-medium]="energy() === 'MEDIUM'"
      [class.energy-low]="energy() === 'LOW'"
      aria-hidden="true"
    >
      <img [src]="picture()" alt="" width="256" height="256" decoding="async" />
    </span>
  `
})
export class PetAvatarComponent {
  readonly species = input.required<Species>();
  readonly energy = input<EnergyLevel>('MEDIUM');
  readonly adopted = input<boolean>(false);
  readonly size = input<'md' | 'lg'>('md');

  // Every species has a second picture with a happy face for adopted pets
  readonly picture = computed(() => {
    const name = this.species().toLowerCase().replace('_', '-');
    return `pets/${name}${this.adopted() ? '-adopted' : ''}.webp`;
  });
}
