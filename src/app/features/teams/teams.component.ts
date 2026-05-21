import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TRAINER_ID } from '../../core/constants';
import { Team } from '../../core/models';
import { LocalGraphqlService } from '../../core/graphql/local.service';

@Component({
  selector: 'app-teams',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './teams.component.html',
  styleUrl: './teams.component.scss',
})
export class TeamsComponent implements OnInit {
  private readonly local = inject(LocalGraphqlService);

  teams = signal<Team[]>([]);
  loading = signal(false);
  message = signal<string | null>(null);

  formName = '';
  formPokemonIds = '';
  editingId: number | null = null;

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.local.getTeams().subscribe({
      next: (t) => {
        this.teams.set(t);
        this.loading.set(false);
      },
      error: () => {
        this.message.set('Could not load teams. Is json-graphql-server running on :4000?');
        this.loading.set(false);
      },
    });
  }

  startEdit(team: Team): void {
    this.editingId = team.id;
    this.formName = team.name;
    this.formPokemonIds = team.pokemon_ids.join(', ');
  }

  cancelEdit(): void {
    this.editingId = null;
    this.formName = '';
    this.formPokemonIds = '';
  }

  save(): void {
    const pokemon_ids = this.formPokemonIds
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n));

    if (!this.formName.trim()) {
      this.message.set('Team name is required.');
      return;
    }

    const payload = {
      trainer_id: TRAINER_ID,
      name: this.formName.trim(),
      pokemon_ids,
      created_at: new Date().toISOString(),
    };

    const req =
      this.editingId != null
        ? this.local.updateTeam({ ...payload, id: this.editingId } as Team)
        : this.local.createTeam(payload);

    req.subscribe({
      next: () => {
        this.message.set(this.editingId ? 'Team updated.' : 'Team created.');
        this.cancelEdit();
        this.reload();
      },
      error: () => this.message.set('Mutation failed.'),
    });
  }

  remove(id: number): void {
    if (!confirm('Delete this team?')) return;
    this.local.deleteTeam(id).subscribe({
      next: () => {
        this.message.set('Team deleted.');
        this.reload();
      },
      error: () => this.message.set('Delete failed.'),
    });
  }
}
