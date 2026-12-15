import { Component, inject } from '@angular/core';
import { Report } from '../../core/models';
import { PetService } from '../../core/services/pet.service';
import { ReportService } from '../../core/services/report.service';
import { SightingsListComponent } from '../../shared/sightings-list.component';

@Component({
  selector: 'app-home',
  imports: [SightingsListComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly pets = inject(PetService);
  protected readonly lost = inject(ReportService).activeReports;

  protected photoOf(report: Report): string | undefined {
    return this.pets.findForReport(report)?.photo || undefined;
  }
}
