import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AnimalService } from '../../../core/services/animalService';
import { AnimalHealthRecordService } from '../../../core/services/animalHealthRecordService';
import { AuthService } from '../../../core/services/authService';
import { CalendarStateService } from '../../../core/services/calendar-state.service';
import { Animal } from '../../../core/models/pet-paradise.models';
import {
  AnimalHealthRecord,
  AnimalHealthRecordType,
  NewAnimalHealthRecord
} from '../../../core/models/animal-health-record.model';
import { PetAvatarComponent } from '../../../shared/pet-avatar/pet-avatar';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';

@Component({
  selector: 'app-animal-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PetAvatarComponent, PawLoaderComponent],
  templateUrl: './animal-detail.html',
  styleUrl: './animal-detail.scss'
})
export class AnimalDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private animalService = inject(AnimalService);
  private healthRecordService = inject(AnimalHealthRecordService);
  private calendar = inject(CalendarStateService);
  readonly auth = inject(AuthService);

  readonly animal = signal<Animal | null>(null);
  readonly healthRecords = signal<AnimalHealthRecord[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bannerMessage = signal<string | null>(null);
  readonly isLoadingHealthRecords = signal<boolean>(false);
  readonly healthRecordsError = signal<string | null>(null);
  readonly isSavingHealthRecord = signal<boolean>(false);
  readonly isBookingMeetAndGreet = signal<boolean>(false);

  readonly today = this.getToday();
  readonly healthRecordTypes: AnimalHealthRecordType[] = [
    'VACCINATION',
    'CHECKUP',
    'TREATMENT',
    'MEDICATION',
    'OTHER'
  ];
  meetAndGreetTime = '';
  newHealthRecord = {
    recordType: 'CHECKUP' as AnimalHealthRecordType,
    recordDate: this.today,
    description: '',
    nextDueDate: ''
  };

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam);
    if (!id) {
      this.errorMessage.set('Invalid animal ID.');
      return;
    }
    this.loadAnimal(id);
  }

  loadAnimal(id: number): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.animalService.getAnimalById(id).subscribe({
      next: (data) => {
        this.animal.set(data);
        this.isLoading.set(false);
        this.loadHealthRecords(data.id);
      },
      error: () => {
        this.errorMessage.set('Could not load pet details.');
        this.isLoading.set(false);
      }
    });
  }

  onAdopt(): void {
    const pet = this.animal();
    if (!pet || !this.auth.customerId() || pet.status !== 'AVAILABLE') return;

    this.animalService.adoptAnimal(pet).subscribe({
      next: (updated) => {
        this.animal.set(updated);
        this.bannerMessage.set(`Congratulations! You adopted ${pet.animalName}.`);
      },
      error: () => {
        this.bannerMessage.set('Could not complete adoption.');
      }
    });
  }

  loadHealthRecords(animalId: number): void {
    this.isLoadingHealthRecords.set(true);
    this.healthRecordsError.set(null);
    this.healthRecordService.getRecords(animalId).subscribe({
      next: (records) => {
        this.healthRecords.set(records);
        this.isLoadingHealthRecords.set(false);
      },
      error: () => {
        this.healthRecordsError.set("Could not load this animal's care records.");
        this.isLoadingHealthRecords.set(false);
      }
    });
  }

  onAddHealthRecord(animal: Animal): void {
    if (!this.auth.isStaff()) return;
    this.isSavingHealthRecord.set(true);
    this.healthRecordsError.set(null);

    const record: NewAnimalHealthRecord = {
      ...this.newHealthRecord,
      nextDueDate: this.newHealthRecord.nextDueDate || null
    };
    this.healthRecordService.createRecord(animal.id, record).subscribe({
      next: (created) => {
        this.healthRecords.update((records) => [created, ...records]);
        this.newHealthRecord = {
          recordType: 'CHECKUP',
          recordDate: this.today,
          description: '',
          nextDueDate: ''
        };
        this.isSavingHealthRecord.set(false);
      },
      error: () => {
        this.healthRecordsError.set('Could not save the care record. Check the dates and try again.');
        this.isSavingHealthRecord.set(false);
      }
    });
  }

  onBookMeetAndGreet(animal: Animal): void {
    if (this.auth.isStaff() || !this.auth.customerId()) return;

    const selectedTime = new Date(this.meetAndGreetTime);
    if (!this.meetAndGreetTime || selectedTime.getTime() <= Date.now()) {
      this.bannerMessage.set('Choose a future date and time for your meet-and-greet.');
      return;
    }
    if (selectedTime.getDay() === 0 || selectedTime.getDay() === 6) {
      this.bannerMessage.set('The shelter is closed on weekends. Choose Monday–Friday.');
      return;
    }
    if (
      selectedTime.getHours() < 9 ||
      this.calendar.endsAfterClosing(this.meetAndGreetTime, 'MEET_AND_GREET')
    ) {
      this.bannerMessage.set('Choose a time between 9:00 and 16:30, so the visit ends before closing.');
      return;
    }

    this.isBookingMeetAndGreet.set(true);
    this.bannerMessage.set(null);
    this.calendar.bookMeetAndGreet(animal.id, this.meetAndGreetTime).subscribe({
      next: () => {
        this.isBookingMeetAndGreet.set(false);
        this.bannerMessage.set(`Meet-and-greet booked with ${animal.animalName}.`);
        this.meetAndGreetTime = '';
      },
      error: (error: unknown) => {
        this.isBookingMeetAndGreet.set(false);
        this.bannerMessage.set(
          error instanceof HttpErrorResponse && error.status === 409
            ? 'That time conflicts with another appointment. Please choose another time.'
            : 'Could not book the meet-and-greet. Please try again.'
        );
      }
    });
  }

  isOverdue(nextDueDate: string | null): boolean {
    return nextDueDate !== null && nextDueDate < this.today;
  }

  private getToday(): string {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${today.getFullYear()}-${month}-${day}`;
  }
}