import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { AuthService } from 'src/app/auth.service';
import Swal from 'sweetalert2';
import { NavbarComponent } from '../../header-footer/navbar/navbar.component';

@Component({
  selector: 'app-mobile_app',
  templateUrl: './mobile_app.component.html',
  styleUrls: ['./mobile_app.component.css'],
})
export class MobileAppComponent implements OnInit {
  // ==========================
  // Pagination variables
  // ==========================
  currentPage: number = 1;
  itemsPerPage: number = 10;
  itemsPerPageOptions = [5, 10, 20, 50, 100];
  paginatedSongs: any[] = [];
  filteredSongs: any[] = [];

  @ViewChild('addAudioInput') addAudioInput?: ElementRef<HTMLInputElement>;
  @ViewChild('editAudioInput') editAudioInput?: ElementRef<HTMLInputElement>;

  addAudioBase64: string = '';
  addAudioName: string = '';
  isReadingAddAudio: boolean = false;

  editAudioBase64: string = '';
  editAudioName: string = '';
  existingAudioUrl: string = '';
  isReadingEditAudio: boolean = false;

  token: any = '';
  user_id: any = '';
  song_list: any[] = [];

  searchLyrics: string = '';

  constructor(
    private _auth: AuthService,
    private _fb: FormBuilder,
    private router: Router,
    private service: CookieService,
    private datepipe: DatePipe,
    private navbar: NavbarComponent
  ) { }

  // ==========================
  // Forms
  // ==========================
  dashboard_casrol_form = this._fb.group({ title: [''], url: [''], detail: [''], type: ['1'], status: ['1'] });
  dashboard_program_form = this._fb.group({ title: [''], url: [''], detail: [''], type: ['2'], status: ['1'] });
  user_form = this._fb.group({ username: [''], password: [''], full_name: [''], user_id: [''], status: ['1'], user_type: ['1'], image: [''] });
  lyrics_form = this._fb.group({ song: [''], name: [''], serial_no: [''], artist: [''], language: [''], album: [''], image: [''], video_url: [''], audio_url: [''] });
  lyrics_form_edit = this._fb.group({ id: [''], song: [''], name: [''], serial_no: [''], artist: [''], language: [''], album: [''], image: [''], video_url: [''], audio_url: [''] });

  ngOnInit(): void {
    this.token = this.service.get('token');
    this.user_id = this.service.get('user_id');
    if (this.token) {
      this.get_song_no();
      this.validateToken();
      this.get_songs();
    }
  }

  // ==========================
  // Pagination Methods
  // ==========================
  private applyFilter(): any[] {
    const query = (this.searchLyrics || '').trim().toLowerCase();
    this.filteredSongs = this.song_list.filter(
      (song) => !query || (song?.name || '').toLowerCase().includes(query)
    );
    return this.filteredSongs;
  }

  onSearchChange(): void {
    this.currentPage = 1;
    this.updatePaginatedSongs();
  }

  updatePaginatedSongs(): void {
    const filtered = this.applyFilter();
    const total = Math.max(1, Math.ceil(filtered.length / this.itemsPerPage));
    if (this.currentPage > total) this.currentPage = total;
    if (this.currentPage < 1) this.currentPage = 1;
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.paginatedSongs = filtered.slice(start, end);
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages()) {
      this.currentPage++;
      this.updatePaginatedSongs();
    }
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.updatePaginatedSongs();
    }
  }

  onItemsPerPageChange(event: any): void {
    this.itemsPerPage = +event.target.value;
    this.currentPage = 1;
    this.updatePaginatedSongs();
  }

  totalPages(): number {
    return Math.ceil(this.filteredSongs.length / this.itemsPerPage);
  }
  // ==========================
  // Audio File Helpers (MP3 -> Base64)
  // ==========================
  private isValidMp3(file: File): boolean {
    const ext = file.name.toLowerCase().endsWith('.mp3');
    return ext || file.type === 'audio/mpeg' || file.type === 'audio/mp3';
  }

  onAddAudioChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.addAudioBase64 = '';
    this.addAudioName = '';
    this.isReadingAddAudio = false;
    this.lyrics_form.patchValue({ audio_url: '' });

    if (!file) return;

    if (!this.isValidMp3(file)) {
      Swal.fire({ title: 'File Error', text: 'Please select an MP3 audio file.', icon: 'error' });
      input.value = '';
      return;
    }

    this.addAudioName = file.name;
    this.isReadingAddAudio = true;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes('base64,') ? result.split('base64,')[1] : result;
      this.addAudioBase64 = base64;
      this.lyrics_form.patchValue({ audio_url: base64 });
      this.isReadingAddAudio = false;
    };
    reader.onerror = () => {
      this.isReadingAddAudio = false;
      this.addAudioBase64 = '';
      this.addAudioName = '';
      input.value = '';
      Swal.fire({ title: 'Error', text: 'Failed to read the selected audio file.', icon: 'error' });
    };
    reader.readAsDataURL(file);
  }

  clearAddAudio(): void {
    this.addAudioBase64 = '';
    this.addAudioName = '';
    this.isReadingAddAudio = false;
    this.lyrics_form.patchValue({ audio_url: '' });
    if (this.addAudioInput?.nativeElement) this.addAudioInput.nativeElement.value = '';
  }

  onEditAudioChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.editAudioBase64 = '';
    this.editAudioName = '';
    this.isReadingEditAudio = false;
    this.lyrics_form_edit.patchValue({ audio_url: this.existingAudioUrl || '' });

    if (!file) return;

    if (!this.isValidMp3(file)) {
      Swal.fire({ title: 'File Error', text: 'Please select an MP3 audio file.', icon: 'error' });
      input.value = '';
      return;
    }

    this.editAudioName = file.name;
    this.isReadingEditAudio = true;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes('base64,') ? result.split('base64,')[1] : result;
      this.editAudioBase64 = base64;
      this.lyrics_form_edit.patchValue({ audio_url: base64 });
      this.isReadingEditAudio = false;
    };
    reader.onerror = () => {
      this.isReadingEditAudio = false;
      this.editAudioBase64 = '';
      this.editAudioName = '';
      this.lyrics_form_edit.patchValue({ audio_url: this.existingAudioUrl || '' });
      input.value = '';
      Swal.fire({ title: 'Error', text: 'Failed to read the selected audio file.', icon: 'error' });
    };
    reader.readAsDataURL(file);
  }

  clearEditAudioSelection(): void {
    this.editAudioBase64 = '';
    this.editAudioName = '';
    this.isReadingEditAudio = false;
    this.lyrics_form_edit.patchValue({ audio_url: this.existingAudioUrl || '' });
    if (this.editAudioInput?.nativeElement) this.editAudioInput.nativeElement.value = '';
  }

  getAudioFileName(url: string): string {
    if (!url) return '';
    try {
      return decodeURIComponent(url.split('?')[0].split('/').pop() || url);
    } catch {
      return url.split('/').pop() || url;
    }
  }

  // ==========================
  // Songs CRUD
  // ==========================
  submit_lyrics(): any {
    if (this.isReadingAddAudio) {
      return Swal.fire({ title: 'Please wait', text: 'Audio file is still loading...', icon: 'info' });
    }
    const body = {
      ...this.lyrics_form.value,
      index: this.lyrics_form.value.serial_no,
      audio_url: this.addAudioBase64 || '',
    };
    if (!body.name) return Swal.fire({ title: 'Please Enter Song Name', icon: 'info' });
    if (!body.serial_no) return Swal.fire({ title: 'Please Enter Song No.', icon: 'info' });
    if (!body.song) return Swal.fire({ title: 'Please Enter Lyrics', icon: 'info' });

    this._auth.set_songs(body).subscribe((res: any) => {
      if (res.status === 'success') {
        Swal.fire({ title: 'Submitted Successfully', icon: 'success' });
        this.lyrics_form.reset();
        this.clearAddAudio();
        this.get_song_no();
        this.get_songs();
      } else Swal.fire({ title: res.message, icon: 'error' });
    });
  }

  get_song_no() {
    const body = { token: this.token };
    this._auth.get_latest_song_no(body).subscribe((res: any) => {
      if (res.status === 'success') this.lyrics_form.patchValue({ serial_no: res.data });
    });
  }

  edit_song(item: any) {
    this.editAudioBase64 = '';
    this.editAudioName = '';
    this.isReadingEditAudio = false;
    this.existingAudioUrl = item.audio_url || '';
    if (this.editAudioInput?.nativeElement) this.editAudioInput.nativeElement.value = '';
    this.lyrics_form_edit.patchValue({
      ...item,
      audio_url: this.existingAudioUrl,
    });
  }

  update_song(): any {
    if (this.isReadingEditAudio) {
      return Swal.fire({ title: 'Please wait', text: 'Audio file is still loading...', icon: 'info' });
    }
    const body = {
      ...this.lyrics_form_edit.value,
      index: this.lyrics_form_edit.value.serial_no,
      audio_url: this.editAudioBase64 ? this.editAudioBase64 : this.existingAudioUrl || '',
    };
    if (!body.name) return Swal.fire({ title: 'Please Enter Song Name', icon: 'info' });
    if (!body.serial_no) return Swal.fire({ title: 'Please Enter Song No.', icon: 'info' });
    if (!body.song) return Swal.fire({ title: 'Please Enter Lyrics', icon: 'info' });

    this._auth.update_song(body).subscribe((res: any) => {
      if (res.status === 'success') {
        Swal.fire({ title: 'Submitted Successfully', icon: 'success' });
        this.lyrics_form_edit.reset();
        this.existingAudioUrl = '';
        this.clearEditAudioSelection();
        this.get_songs();
        (<HTMLElement>document.getElementById('close_edit_song')).click();
      } else Swal.fire({ title: res.message, icon: 'error' });
    });
  }

  get_songs() {
    const body = { token: this.token };
    this._auth.get_songs(body).subscribe((res: any) => {
      if (res.status === 'success') {
        this.song_list = res.data || [];
        this.updatePaginatedSongs();
      }
    });
  }

  validateToken() {
    const body = { token: this.token };
    this._auth.validate_token(body).subscribe((res: any) => {
      if (res.status === 'success') {
        this.service.set('full_name', res.data.full_name);
        this.service.set('token', res.data.token);
        this.service.set('user_id', res.data.user_id);

        const array = res.data.module_access.split(',');
        if (!array.includes('2')) {
          this.service.deleteAll();
          localStorage.clear();
          sessionStorage.clear();
          this.token = '';
          this.router.navigate(['/home']);
          this.navbar.ngOnInit();
        }
      } else {
        this.service.deleteAll();
        localStorage.clear();
        sessionStorage.clear();
        this.token = '';
      }
    });
  }
}