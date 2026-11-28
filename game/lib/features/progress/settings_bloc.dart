import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'save_repository.dart';

sealed class SettingsEvent {
  const SettingsEvent();
}

class SettingsStarted extends SettingsEvent {
  const SettingsStarted();
}

class SoundToggled extends SettingsEvent {
  const SoundToggled(this.on);
  final bool on;
}

class ReduceShakeToggled extends SettingsEvent {
  const ReduceShakeToggled(this.on);
  final bool on;
}

/// `null` = idioma del sistema.
class LocaleChanged extends SettingsEvent {
  const LocaleChanged(this.code);
  final String? code;
}

class SettingsState extends Equatable {
  const SettingsState({this.sound = true, this.reduceShake = false, this.locale});
  final bool sound, reduceShake;
  final String? locale;
  @override
  List<Object?> get props => [sound, reduceShake, locale];
}

class SettingsBloc extends Bloc<SettingsEvent, SettingsState> {
  SettingsBloc(this._repo) : super(const SettingsState()) {
    on<SettingsStarted>((e, emit) async => emit(_from(await _repo.load())));
    on<SoundToggled>((e, emit) async => emit(_from(await _repo.update((s) => s.copyWith(sound: e.on)))));
    on<ReduceShakeToggled>((e, emit) async => emit(_from(await _repo.update((s) => s.copyWith(reduceShake: e.on)))));
    on<LocaleChanged>((e, emit) async => emit(_from(await _repo.update((s) => s.copyWith(locale: e.code, clearLocale: e.code == null)))));
  }
  final SaveRepository _repo;
  SettingsState _from(dynamic d) => SettingsState(sound: d.sound as bool, reduceShake: d.reduceShake as bool, locale: d.locale as String?);
}
