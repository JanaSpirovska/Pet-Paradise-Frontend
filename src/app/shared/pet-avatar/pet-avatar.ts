import { Component, input } from '@angular/core';
import { EnergyLevel, Species } from '../../core/models/pet-paradise.models';

@Component({
  selector: 'app-pet-avatar',
  standalone: true,
  template: `
    <span
      class="pet-avatar"
      [class.lg]="size() === 'lg'"
      [class.energy-high]="energy() === 'HIGH'"
      [class.energy-medium]="energy() === 'MEDIUM'"
      [class.energy-low]="energy() === 'LOW'"
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64">
        @switch (species()) {
          @case ('DOG') {
            <ellipse cx="14" cy="34" rx="8" ry="14" transform="rotate(14 14 34)" fill="#b45309" />
            <ellipse cx="50" cy="34" rx="8" ry="14" transform="rotate(-14 50 34)" fill="#b45309" />
            <circle cx="32" cy="34" r="19" fill="#f59e0b" />
            <ellipse cx="32" cy="42" rx="11" ry="8" fill="#fef3c7" />
            <ellipse cx="19" cy="38" rx="3.5" ry="2" fill="#fb7185" opacity="0.5" />
            <ellipse cx="45" cy="38" rx="3.5" ry="2" fill="#fb7185" opacity="0.5" />
            @if (adopted()) {
              <path d="M21 31 Q25 26 29 31 M35 31 Q39 26 43 31" fill="none" stroke="#18222a" stroke-width="2.2" stroke-linecap="round" />
            } @else {
              <circle cx="25" cy="30" r="2.8" fill="#18222a" />
              <circle cx="39" cy="30" r="2.8" fill="#18222a" />
              <circle cx="26" cy="29" r="0.9" fill="#fff" />
              <circle cx="40" cy="29" r="0.9" fill="#fff" />
            }
            <ellipse cx="32" cy="37" rx="3.4" ry="2.4" fill="#18222a" />
            <path d="M28 41 Q32 45 36 41" fill="none" stroke="#18222a" stroke-width="1.7" stroke-linecap="round" />
          }

          @case ('CAT') {
            <polygon points="14,30 12,10 28,22" fill="#475569" />
            <polygon points="17,27 16,15 26,23" fill="#fda4af" opacity="0.75" />
            <polygon points="50,30 52,10 36,22" fill="#475569" />
            <polygon points="47,27 48,15 38,23" fill="#fda4af" opacity="0.75" />
            <circle cx="32" cy="35" r="18" fill="#64748b" />
            <path d="M27 19 L28 24 M32 18 L32 24 M37 19 L36 24" stroke="#334155" stroke-width="2" stroke-linecap="round" />
            <ellipse cx="32" cy="41" rx="10" ry="7" fill="#f6f4ef" />
            <ellipse cx="20" cy="38" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.45" />
            <ellipse cx="44" cy="38" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M21 33 Q25 28 29 33 M35 33 Q39 28 43 33" fill="none" stroke="#18222a" stroke-width="2.2" stroke-linecap="round" />
            } @else {
              <circle cx="25" cy="32" r="2.8" fill="#18222a" />
              <circle cx="39" cy="32" r="2.8" fill="#18222a" />
              <circle cx="26" cy="31" r="0.9" fill="#fff" />
              <circle cx="40" cy="31" r="0.9" fill="#fff" />
            }
            <polygon points="32,39 29.5,36.5 34.5,36.5" fill="#fb7185" />
            <path d="M16 37 L7 35 M16 40 L7 42 M48 37 L57 35 M48 40 L57 42" stroke="#1e293b" stroke-width="1.3" stroke-linecap="round" />
          }

          @case ('RABBIT') {
            <ellipse cx="22" cy="17" rx="5.5" ry="13" transform="rotate(-10 22 17)" fill="#f3ede4" stroke="#d2cbc0" stroke-width="1.2" />
            <ellipse cx="22" cy="18" rx="3" ry="9" transform="rotate(-10 22 18)" fill="#fda4af" opacity="0.7" />
            <ellipse cx="42" cy="17" rx="5.5" ry="13" transform="rotate(10 42 17)" fill="#f3ede4" stroke="#d2cbc0" stroke-width="1.2" />
            <ellipse cx="42" cy="18" rx="3" ry="9" transform="rotate(10 42 18)" fill="#fda4af" opacity="0.7" />
            <ellipse cx="32" cy="39" rx="19" ry="16" fill="#fffaf3" stroke="#d2cbc0" stroke-width="1.2" />
            <ellipse cx="19" cy="41" rx="3.8" ry="2.2" fill="#fb7185" opacity="0.45" />
            <ellipse cx="45" cy="41" rx="3.8" ry="2.2" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M21 37 Q25 32 29 37 M35 37 Q39 32 43 37" fill="none" stroke="#18222a" stroke-width="2.1" stroke-linecap="round" />
            } @else {
              <circle cx="25" cy="36" r="2.7" fill="#18222a" />
              <circle cx="39" cy="36" r="2.7" fill="#18222a" />
              <circle cx="26" cy="35" r="0.9" fill="#fff" />
              <circle cx="40" cy="35" r="0.9" fill="#fff" />
            }
            <polygon points="32,42 29.3,39.5 34.7,39.5" fill="#fb7185" />
            <path d="M29 44 Q30.5 46.5 32 44 Q33.5 46.5 35 44" fill="none" stroke="#18222a" stroke-width="1.5" stroke-linecap="round" />
          }

          @case ('HAMSTER') {
            <circle cx="17" cy="21" r="6" fill="#d97706" />
            <circle cx="17" cy="21" r="3.4" fill="#fda4af" opacity="0.7" />
            <circle cx="47" cy="21" r="6" fill="#d97706" />
            <circle cx="47" cy="21" r="3.4" fill="#fda4af" opacity="0.7" />
            <ellipse cx="32" cy="36" rx="20" ry="17" fill="#f59e0b" />
            <ellipse cx="22" cy="41" rx="9" ry="7.5" fill="#fffbeb" />
            <ellipse cx="42" cy="41" rx="9" ry="7.5" fill="#fffbeb" />
            <ellipse cx="32" cy="43" rx="10" ry="7" fill="#fffbeb" />
            <ellipse cx="18" cy="40" rx="3.4" ry="2.2" fill="#fb7185" opacity="0.5" />
            <ellipse cx="46" cy="40" rx="3.4" ry="2.2" fill="#fb7185" opacity="0.5" />
            @if (adopted()) {
              <path d="M21 34 Q25 29 29 34 M35 34 Q39 29 43 34" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="25" cy="33" r="2.6" fill="#18222a" />
              <circle cx="39" cy="33" r="2.6" fill="#18222a" />
              <circle cx="25.9" cy="32" r="0.9" fill="#fff" />
              <circle cx="39.9" cy="32" r="0.9" fill="#fff" />
            }
            <ellipse cx="32" cy="38.5" rx="2.6" ry="2" fill="#fb7185" />
            <path d="M29.5 41.5 Q32 44 34.5 41.5" fill="none" stroke="#18222a" stroke-width="1.5" stroke-linecap="round" />
          }

          @case ('GUINEA_PIG') {
            <ellipse cx="15" cy="27" rx="6.5" ry="4.5" transform="rotate(-35 15 27)" fill="#9a3412" />
            <ellipse cx="49" cy="27" rx="6.5" ry="4.5" transform="rotate(35 49 27)" fill="#57534e" />
            <ellipse cx="32" cy="38" rx="21" ry="16" fill="#fef3c7" stroke="#e5e0d8" stroke-width="1" />
            <path d="M12 37 C12 24 24 21 30 23 L26 36 C21 39 14 42 12 37 Z" fill="#c2410c" />
            <path d="M52 37 C52 24 41 21 36 24 L39 36 C43 40 50 42 52 37 Z" fill="#57534e" />
            <ellipse cx="19" cy="43" rx="3.4" ry="2" fill="#fb7185" opacity="0.45" />
            <ellipse cx="45" cy="43" rx="3.4" ry="2" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M21 36 Q25 31 29 36 M35 36 Q39 31 43 36" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="24" cy="35" r="2.7" fill="#18222a" />
              <circle cx="40" cy="35" r="2.7" fill="#18222a" />
              <circle cx="24.9" cy="34" r="0.9" fill="#fff" />
              <circle cx="40.9" cy="34" r="0.9" fill="#fff" />
            }
            <ellipse cx="32" cy="41" rx="3.2" ry="2.2" fill="#fb7185" />
            <path d="M29.5 44 Q32 46.5 34.5 44" fill="none" stroke="#18222a" stroke-width="1.5" stroke-linecap="round" />
          }

          @case ('CHINCHILLA') {
            <ellipse cx="16" cy="20" rx="9" ry="10.5" transform="rotate(-24 16 20)" fill="#94a3b8" />
            <ellipse cx="16" cy="20.5" rx="6" ry="7.2" transform="rotate(-24 16 20.5)" fill="#fbcfe8" />
            <ellipse cx="48" cy="20" rx="9" ry="10.5" transform="rotate(24 48 20)" fill="#94a3b8" />
            <ellipse cx="48" cy="20.5" rx="6" ry="7.2" transform="rotate(24 48 20.5)" fill="#fbcfe8" />
            <ellipse cx="32" cy="39" rx="19.5" ry="16" fill="#cbd5e1" />
            <ellipse cx="32" cy="30" rx="14" ry="8" fill="#94a3b8" opacity="0.45" />
            <ellipse cx="32" cy="45" rx="12" ry="8" fill="#f8fafc" />
            <ellipse cx="19" cy="41" rx="3.5" ry="2" fill="#fb7185" opacity="0.45" />
            <ellipse cx="45" cy="41" rx="3.5" ry="2" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M21 36 Q25 31 29 36 M35 36 Q39 31 43 36" fill="none" stroke="#18222a" stroke-width="2.1" stroke-linecap="round" />
            } @else {
              <circle cx="24.5" cy="35" r="3" fill="#18222a" />
              <circle cx="39.5" cy="35" r="3" fill="#18222a" />
              <circle cx="25.6" cy="33.9" r="1" fill="#fff" />
              <circle cx="40.6" cy="33.9" r="1" fill="#fff" />
            }
            <ellipse cx="32" cy="41" rx="2.7" ry="1.9" fill="#334155" />
            <path d="M16 40 L6 38 M16 43 L6 45 M48 40 L58 38 M48 43 L58 45" stroke="#475569" stroke-width="1.2" stroke-linecap="round" />
          }

          @case ('PARROT') {
            <path d="M29 14 Q26 6 33 12 Q35 5 39 14" fill="#f59e0b" />
            <circle cx="32" cy="34" r="18" fill="#14b8a6" />
            <ellipse cx="32" cy="42" rx="13" ry="10" fill="#fef3c7" opacity="0.55" />
            <ellipse cx="20" cy="38" rx="3.5" ry="2.5" fill="#fb7185" opacity="0.55" />
            <ellipse cx="44" cy="38" rx="3.5" ry="2.5" fill="#fb7185" opacity="0.55" />
            @if (adopted()) {
              <path d="M20 31 Q24 26 28 31 M36 31 Q40 26 44 31" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="24" cy="30" r="3.2" fill="#fff" />
              <circle cx="40" cy="30" r="3.2" fill="#fff" />
              <circle cx="24.5" cy="30" r="1.9" fill="#18222a" />
              <circle cx="40.5" cy="30" r="1.9" fill="#18222a" />
            }
            <path d="M27 36 Q32 33 37 36 Q36 45 32 47 Q28 45 27 36 Z" fill="#d97706" />
            <path d="M28 40 Q32 42 36 40" fill="none" stroke="#92400e" stroke-width="1.4" stroke-linecap="round" />
          }

          @case ('FERRET') {
            <circle cx="17" cy="21" r="6" fill="#e7e5e4" stroke="#78716c" stroke-width="1.2" />
            <circle cx="17" cy="21" r="3" fill="#a8a29e" />
            <circle cx="47" cy="21" r="6" fill="#e7e5e4" stroke="#78716c" stroke-width="1.2" />
            <circle cx="47" cy="21" r="3" fill="#a8a29e" />
            <ellipse cx="32" cy="36" rx="18.5" ry="17" fill="#fafaf9" stroke="#d6d3d1" stroke-width="1" />
            <!-- Bandit mask -->
            <path d="M14 31 Q22 25 32 30 Q42 25 50 31 Q49 38 40 37 Q35 35 32 33 Q29 35 24 37 Q15 38 14 31 Z" fill="#57534e" />
            @if (adopted()) {
              <path d="M20 33 Q24 29 28 33 M36 33 Q40 29 44 33" fill="none" stroke="#fafaf9" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="24" cy="33" r="2.6" fill="#18222a" />
              <circle cx="40" cy="33" r="2.6" fill="#18222a" />
              <circle cx="25" cy="32" r="0.9" fill="#fff" />
              <circle cx="41" cy="32" r="0.9" fill="#fff" />
            }
            <ellipse cx="32" cy="40.5" rx="3.2" ry="2.2" fill="#fb7185" />
            <path d="M28.5 44 Q32 47 35.5 44" fill="none" stroke="#18222a" stroke-width="1.6" stroke-linecap="round" />
          }

          @case ('HEDGEHOG') {
            <path d="M10 38 L13 24 L20 20 L25 13 L32 18 L39 13 L44 20 L51 24 L54 38 Q32 54 10 38 Z" fill="#78350f" />
            <circle cx="19" cy="27" r="4" fill="#d6b892" />
            <circle cx="45" cy="27" r="4" fill="#d6b892" />
            <ellipse cx="32" cy="39" rx="16" ry="13.5" fill="#f3dfc1" />
            <ellipse cx="21" cy="41" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
            <ellipse cx="43" cy="41" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M22 37 Q25.5 33 29 37 M35 37 Q38.5 33 42 37" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="25.5" cy="36" r="2.5" fill="#18222a" />
              <circle cx="38.5" cy="36" r="2.5" fill="#18222a" />
              <circle cx="26.3" cy="35" r="0.8" fill="#fff" />
              <circle cx="39.3" cy="35" r="0.8" fill="#fff" />
            }
            <circle cx="32" cy="41.5" r="2.8" fill="#18222a" />
            <path d="M29 45 Q32 47.5 35 45" fill="none" stroke="#18222a" stroke-width="1.5" stroke-linecap="round" />
          }

          @case ('RAT') {
            <circle cx="17" cy="20" r="8.5" fill="#94a3b8" />
            <circle cx="17" cy="20" r="5.5" fill="#fbcfe8" />
            <circle cx="47" cy="20" r="8.5" fill="#94a3b8" />
            <circle cx="47" cy="20" r="5.5" fill="#fbcfe8" />
            <path d="M16 34 Q18 22 32 22 Q46 22 48 34 Q46 49 32 52 Q18 49 16 34 Z" fill="#64748b" />
            <path d="M22 39 Q32 35 42 39 Q40 49 32 51.5 Q24 49 22 39 Z" fill="#f1f5f9" />
            @if (adopted()) {
              <path d="M22 34 Q25.5 30 29 34 M35 34 Q38.5 30 42 34" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="25" cy="33" r="2.5" fill="#18222a" />
              <circle cx="39" cy="33" r="2.5" fill="#18222a" />
              <circle cx="25.8" cy="32" r="0.8" fill="#fff" />
              <circle cx="39.8" cy="32" r="0.8" fill="#fff" />
            }
            <circle cx="32" cy="48.5" r="3" fill="#fb7185" />
            <path d="M23 45 L8 42 M23 48 L9 50 M41 45 L56 42 M41 48 L55 50" stroke="#334155" stroke-width="1.2" stroke-linecap="round" />
          }

          @case ('MOUSE') {
            <circle cx="15" cy="20" r="10.5" fill="#a8a29e" />
            <circle cx="15" cy="20" r="7" fill="#fda4af" opacity="0.75" />
            <circle cx="49" cy="20" r="10.5" fill="#a8a29e" />
            <circle cx="49" cy="20" r="7" fill="#fda4af" opacity="0.75" />
            <ellipse cx="32" cy="39" rx="16.5" ry="14" fill="#d6d3d1" />
            <ellipse cx="21" cy="41" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
            <ellipse cx="43" cy="41" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M22 37 Q25.5 32 29 37 M35 37 Q38.5 32 42 37" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="25.5" cy="36" r="2.6" fill="#18222a" />
              <circle cx="38.5" cy="36" r="2.6" fill="#18222a" />
              <circle cx="26.3" cy="35" r="0.9" fill="#fff" />
              <circle cx="39.3" cy="35" r="0.9" fill="#fff" />
            }
            <circle cx="32" cy="42.5" r="2.7" fill="#fb7185" />
            <path d="M19 42 L8 40 M19 45 L8 47 M45 42 L56 40 M45 45 L56 47" stroke="#57534e" stroke-width="1.2" stroke-linecap="round" />
          }

          @case ('TURTLE') {
            <!-- Shell behind head -->
            <ellipse cx="32" cy="48" rx="22" ry="10" fill="#0f766e" />
            <path d="M18 46 Q32 39 46 46" fill="none" stroke="#5eead4" stroke-width="1.8" opacity="0.65" />
            <ellipse cx="14" cy="49" rx="5.5" ry="3.5" fill="#4ade80" />
            <ellipse cx="50" cy="49" rx="5.5" ry="3.5" fill="#4ade80" />
            <circle cx="32" cy="30" r="15.5" fill="#4ade80" />
            <ellipse cx="22" cy="33" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
            <ellipse cx="42" cy="33" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M22 28 Q25.5 23 29 28 M35 28 Q38.5 23 42 28" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="25.5" cy="27" r="2.6" fill="#18222a" />
              <circle cx="38.5" cy="27" r="2.6" fill="#18222a" />
              <circle cx="26.3" cy="26" r="0.9" fill="#fff" />
              <circle cx="39.3" cy="26" r="0.9" fill="#fff" />
            }
            <path d="M26 35 Q32 40 38 35" fill="none" stroke="#18222a" stroke-width="1.8" stroke-linecap="round" />
          }

          @case ('LIZARD') {
            <!-- Cute crest bumps -->
            <circle cx="23" cy="18" r="3" fill="#0d9488" />
            <circle cx="32" cy="15" r="3.4" fill="#0d9488" />
            <circle cx="41" cy="18" r="3" fill="#0d9488" />
            <ellipse cx="32" cy="35" rx="20" ry="16" fill="#10b981" />
            <ellipse cx="32" cy="43" rx="14" ry="7" fill="#a7f3d0" opacity="0.7" />
            <circle cx="20" cy="26" r="6" fill="#34d399" />
            <circle cx="44" cy="26" r="6" fill="#34d399" />
            @if (adopted()) {
              <path d="M16.5 27 Q20 22 23.5 27 M40.5 27 Q44 22 47.5 27" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="20" cy="26" r="3.2" fill="#18222a" />
              <circle cx="44" cy="26" r="3.2" fill="#18222a" />
              <circle cx="21" cy="25" r="1" fill="#fff" />
              <circle cx="45" cy="25" r="1" fill="#fff" />
            }
            <circle cx="29" cy="37" r="1.2" fill="#065f46" />
            <circle cx="35" cy="37" r="1.2" fill="#065f46" />
            <path d="M21 41 Q32 48 43 41" fill="none" stroke="#18222a" stroke-width="1.8" stroke-linecap="round" />
          }

          @case ('SNAKE') {
            <!-- Coiled body -->
            <ellipse cx="32" cy="49" rx="20" ry="7.5" fill="#0d9488" />
            <ellipse cx="32" cy="44" rx="16" ry="6" fill="#14b8a6" />
            <!-- Friendly head -->
            <ellipse cx="32" cy="28" rx="16" ry="13.5" fill="#2dd4bf" />
            <circle cx="26" cy="20" r="2.2" fill="#fde68a" opacity="0.7" />
            <circle cx="38" cy="20" r="2.2" fill="#fde68a" opacity="0.7" />
            @if (adopted()) {
              <path d="M22 27 Q25.5 22 29 27 M35 27 Q38.5 22 42 27" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="25.5" cy="26" r="2.8" fill="#18222a" />
              <circle cx="38.5" cy="26" r="2.8" fill="#18222a" />
              <circle cx="26.4" cy="25" r="0.9" fill="#fff" />
              <circle cx="39.4" cy="25" r="0.9" fill="#fff" />
            }
            <path d="M26 33 Q32 37 38 33" fill="none" stroke="#18222a" stroke-width="1.7" stroke-linecap="round" />
            <path d="M32 35 v5 l-2.2 2.2 M32 40 l2.2 2.2" fill="none" stroke="#fb7185" stroke-width="1.6" stroke-linecap="round" />
          }

          @case ('FISH') {
            <!-- Bubble -->
            <circle cx="48" cy="14" r="3" fill="none" stroke="#0284c7" stroke-width="1.4" opacity="0.7" />
            <circle cx="53" cy="20" r="2" fill="none" stroke="#0284c7" stroke-width="1.2" opacity="0.6" />
            <!-- Tail & fins -->
            <polygon points="18,34 6,22 10,34 6,46" fill="#fb923c" />
            <path d="M25 22 Q32 12 40 22" fill="#fdba74" />
            <ellipse cx="34" cy="34" rx="18" ry="13.5" fill="#f97316" />
            <path d="M29 21 Q25 34 29 47" fill="none" stroke="#fff7ed" stroke-width="3.2" stroke-linecap="round" opacity="0.85" />
            <ellipse cx="39" cy="38" rx="3" ry="1.8" fill="#fb7185" opacity="0.45" />
            @if (adopted()) {
              <path d="M37 31 Q41 26 45 31" fill="none" stroke="#18222a" stroke-width="2" stroke-linecap="round" />
            } @else {
              <circle cx="41" cy="30" r="3.4" fill="#fff" />
              <circle cx="42" cy="30" r="2" fill="#18222a" />
              <circle cx="42.8" cy="29" r="0.8" fill="#fff" />
            }
            <path d="M47 37 Q44 39.5 47 41" fill="none" stroke="#9a3412" stroke-width="1.6" stroke-linecap="round" />
          }
        }
      </svg>
    </span>
  `
})
export class PetAvatarComponent {
  readonly species = input.required<Species>();
  readonly energy = input<EnergyLevel>('MEDIUM');
  readonly adopted = input<boolean>(false);
  readonly size = input<'md' | 'lg'>('md');
}
