import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { AnimalDetailComponent } from './animal-detail';
import { AnimalService } from '../../../core/services/animalService';
import { AnimalHealthRecordService } from '../../../core/services/animalHealthRecordService';
import { AuthService } from '../../../core/services/authService';
import { CalendarStateService } from '../../../core/services/calendar-state.service';
import { Animal } from '../../../core/models/pet-paradise.models';

describe('AnimalDetailComponent meet-and-greet booking', () => {
  let fixture: ComponentFixture<AnimalDetailComponent>;
  let component: AnimalDetailComponent;
  let bookMeetAndGreet: ReturnType<typeof vi.fn>;
  let endsAfterClosing: ReturnType<typeof vi.fn>;

  const animal: Animal = {
    id: 12,
    species: 'DOG',
    breed: 'Mixed',
    animalName: 'Buddy',
    age: 3,
    gender: 'MALE',
    goodWithKids: true,
    energyLevel: 'MEDIUM',
    cuddly: true,
    friendly: true,
    requiresYard: false,
    status: 'AVAILABLE'
  };

  beforeEach(async () => {
    bookMeetAndGreet = vi.fn(() =>
      of({
        id: 23,
        timeOfAppointment: '2030-01-07T10:00:00',
        appointmentType: 'MEET_AND_GREET'
      })
    );

    endsAfterClosing = vi.fn(() => false);

    await TestBed.configureTestingModule({
      imports: [AnimalDetailComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '12' } } }
        },
        {
          provide: AnimalService,
          useValue: { getAnimalById: () => of(animal) }
        },
        {
          provide: AnimalHealthRecordService,
          useValue: { getRecords: () => of([]) }
        },
        {
          provide: AuthService,
          useValue: { isStaff: () => false, customerId: () => 2 }
        },
        {
          provide: CalendarStateService,
          useValue: { bookMeetAndGreet, endsAfterClosing }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AnimalDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it.each(['2030-01-05T10:00', '2030-01-06T10:00'])(
    'rejects a weekend meet-and-greet at %s',
    (dateTime) => {
      component.meetAndGreetTime = dateTime;

      component.onBookMeetAndGreet(animal);

      expect(bookMeetAndGreet).not.toHaveBeenCalled();
      expect(component.bannerMessage()).toContain('closed on weekends');
    }
  );

  it('rejects a meet-and-greet that would run past closing time', () => {
    endsAfterClosing.mockReturnValue(true);
    component.meetAndGreetTime = '2030-01-07T16:45';

    component.onBookMeetAndGreet(animal);

    expect(endsAfterClosing).toHaveBeenCalledWith('2030-01-07T16:45', 'MEET_AND_GREET');
    expect(bookMeetAndGreet).not.toHaveBeenCalled();
    expect(component.bannerMessage()).toContain('before closing');
  });

  it('allows a future weekday meet-and-greet during shelter hours', () => {
    component.meetAndGreetTime = '2030-01-07T10:00';

    component.onBookMeetAndGreet(animal);

    expect(bookMeetAndGreet).toHaveBeenCalledWith(12, '2030-01-07T10:00');
    expect(component.bannerMessage()).toContain('booked');
  });
});
