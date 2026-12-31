class ProfileService {
    loadProfile() {
        return userService.privateRequest('get', '/profile');
    }

    updateProfile(profile) {
        return userService.privateRequest('put', '/profile', profile);
    }
}

const profileService = new ProfileService();
