import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { ProfileComponent } from './profile.component';
import { TrainerStore } from '../../state/trainer.store';
import { LocalGraphqlService } from '../../core/graphql/local.service';

describe('ProfileComponent', () => {
  let fixture: ComponentFixture<ProfileComponent>;
  let component: ProfileComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: Apollo,
          useValue: {
            use: () => ({
              query: () => of({ data: null }),
              mutate: () => of({ data: null }),
            }),
          },
        },
        {
          provide: LocalGraphqlService,
          useValue: {
            getTrainer: () =>
              of({
                id: 1,
                name: 'Ash',
                badge_count: 8,
                region: 'Kanto',
                avatar_url: 'https://example.com/ash.png',
                rank: 'Champion',
              }),
            getTeams: () => of([]),
            getBattles: () => of([]),
            getBattleLogs: () => of([]),
            updateTrainer: () => of(null),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('avatarUrl signal reflects loaded trainer', () => {
    expect(component.avatarUrl()).toBe('https://example.com/ash.png');
  });
});
