import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { RoasteryTitleStrategy } from './roastery-title.strategy';

@Component({ template: '' })
class BlankComponent {}

describe('RoasteryTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'cart', title: 'Cart', component: BlankComponent },
          { path: 'untitled', component: BlankComponent },
        ]),
        { provide: TitleStrategy, useClass: RoasteryTitleStrategy },
      ],
    });
  });

  it('prefixes the page title with the brand', async () => {
    await TestBed.inject(Router).navigateByUrl('/cart');

    expect(TestBed.inject(Title).getTitle()).toBe('Roastery - Cart');
  });

  it('shows the brand alone when a route has no title', async () => {
    await TestBed.inject(Router).navigateByUrl('/untitled');

    expect(TestBed.inject(Title).getTitle()).toBe('Roastery');
  });
});
