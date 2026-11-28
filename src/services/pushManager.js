class PushNotificationManager {
    constructor() {
        this.swRegistration = null;
        this.vapidPublicKey = null;
        this.isSubscribed = false;
    }

    async init() {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
            return false;
        }
        try {
            this.swRegistration = await navigator.serviceWorker.register('/sw.js');
            const subscription = await this.swRegistration.pushManager.getSubscription();
            this.isSubscribed = Boolean(subscription);
            return true;
        } catch (error) {
            console.error('Erro ao registrar service worker:', error);
            return false;
        }
    }

    async fetchVapidPublicKey() {
        if (this.vapidPublicKey) return this.vapidPublicKey;
        const response = await fetch('/api/push/vapid-key/', {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
        });
        if (!response.ok) throw new Error('Chave VAPID indisponivel');
        const data = await response.json();
        this.vapidPublicKey = data.public_key || data.vapid_public_key || data.key;
        if (!this.vapidPublicKey) throw new Error('Chave VAPID invalida');
        return this.vapidPublicKey;
    }

    async requestPermission() {
        try {
            if (!this.swRegistration && !(await this.init())) {
                return { success: false, reason: 'unsupported' };
            }
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                return { success: false, reason: permission };
            }
            const subscription = await this.subscribeUser();
            return { success: Boolean(subscription), subscription, reason: subscription ? null : 'error' };
        } catch (error) {
            console.error('Erro nas notificacoes push:', error);
            return { success: false, reason: 'error' };
        }
    }

    async subscribeUser() {
        try {
            if (!this.swRegistration && !(await this.init())) return null;
            const publicKey = await this.fetchVapidPublicKey();
            const subscription = await this.swRegistration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: this.urlBase64ToUint8Array(publicKey),
            });
            await this.sendSubscriptionToServer(subscription);
            this.isSubscribed = true;
            return subscription;
        } catch (error) {
            console.error('Erro na subscricao push:', error);
            return null;
        }
    }

    async sendSubscriptionToServer(subscription) {
        const token = localStorage.getItem('token');
        if (!token) return false;
        try {
            const response = await fetch('/api/push/save-subscription/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Token ${token}`,
                },
                body: JSON.stringify(subscription),
            });
            return response.ok;
        } catch (error) {
            console.error('Erro ao salvar subscricao:', error);
            return false;
        }
    }

    async unsubscribe() {
        if (!this.swRegistration && !(await this.init())) return;
        try {
            const subscription = await this.swRegistration.pushManager.getSubscription();
            if (subscription) {
                await subscription.unsubscribe();
                const token = localStorage.getItem('token');
                if (token) {
                    await fetch('/api/push/remove-subscription/', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Token ${token}`,
                        },
                        body: JSON.stringify({ endpoint: subscription.endpoint }),
                    });
                }
            }
            this.isSubscribed = false;
        } catch (error) {
            console.error('Erro ao cancelar subscricao:', error);
        }
    }

    async checkSubscription() {
        if (!this.swRegistration && !(await this.init())) return false;
        const subscription = await this.swRegistration.pushManager.getSubscription();
        this.isSubscribed = Boolean(subscription);
        return this.isSubscribed;
    }

    urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }
}

const pushManager = new PushNotificationManager();
export default pushManager;
