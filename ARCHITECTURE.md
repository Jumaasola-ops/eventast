# Architecture Overview

This document provides a comprehensive architecture diagram for the Eventast project. It outlines the entire flow of data from the frontend user interface to the backend services, highlighting the various components involved.

## Architecture Diagram

![Architecture Diagram](link_to_architecture_diagram.png)

### Frontend Pages
- **Home Page**: User sees an overview and options.
- **Event Listing Page**: Displays available events.
- **Event Details Page**: Provides detailed information about a specific event.
- **User Profile Page**: Allows users to manage their profiles and bookings.

### API Endpoints
- **GET /api/events**: Fetch all events.
- **GET /api/events/{id}**: Fetch details for a single event.
- **POST /api/bookings**: Create a new booking.
- **GET /api/user/{id}/bookings**: Fetch all bookings for a user.

### Backend Services
- **Event Service**: Manages event data and logic.
- **User Service**: Handles user authentication and profiles.
- **Booking Service**: Processes event bookings and management.
- **Payment Service**: Manages payment processing and transactions.

### Database Models
- **User Model**: Stores user information.
- **Event Model**: Contains event details (name, date, location, etc.).
- **Booking Model**: Links users to events they have booked.
- **Payment Model**: Contains payment details related to bookings.