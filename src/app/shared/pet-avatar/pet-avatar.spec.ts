import { TestBed } from '@angular/core/testing';
import { Species } from '../../core/models/pet-paradise.models';
import { PetAvatarComponent } from './pet-avatar';

function render(species: Species, adopted: boolean): HTMLElement {
  const fixture = TestBed.createComponent(PetAvatarComponent);
  fixture.componentRef.setInput('species', species);
  fixture.componentRef.setInput('adopted', adopted);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('PetAvatarComponent', () => {
  it('uses the picture named after the species', () => {
    expect(render('GUINEA_PIG', false).querySelector('img')!.getAttribute('src')).toBe('pets/guinea-pig.webp');
  });

  it('shows the happy picture and the adopted badge for an adopted pet', () => {
    const element = render('GUINEA_PIG', true);
    expect(element.querySelector('img')!.getAttribute('src')).toBe('pets/guinea-pig-adopted.webp');
    expect(element.querySelector('.pet-avatar')!.classList).toContain('adopted');
  });
});
