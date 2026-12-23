import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private router: Router, private service: CookieService){}

  canActivate(): boolean | UrlTree {
    const token = this.service.get('token');
    if (token) {
      return true;
    }
    return this.router.createUrlTree(['/login']);
  }

}
