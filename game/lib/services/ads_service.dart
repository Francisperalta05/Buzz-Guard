/// Contrato de publicidad. No hay SDK real: la implementación registrada no hace nada.
abstract class AdsService {
  Future<void> init();
  Future<bool> showInterstitial();
  Future<bool> showRewarded();
}

class NoopAdsService implements AdsService {
  @override
  Future<void> init() async {}
  @override
  Future<bool> showInterstitial() async => false;
  @override
  Future<bool> showRewarded() async => false;
}
