import 'package:shared_preferences/shared_preferences.dart';

import 'save_data.dart';

abstract class SaveStorage {
  Future<String?> read();
  Future<void> write(String data);
}

class PrefsSaveStorage implements SaveStorage {
  static const _key = 'buzz_guard_save';
  @override
  Future<String?> read() async => (await SharedPreferences.getInstance()).getString(_key);
  @override
  Future<void> write(String data) async => (await SharedPreferences.getInstance()).setString(_key, data);
}

/// Guarda y recupera el estado completo; ProgressBloc y SettingsBloc comparten una sola copia.
class SaveRepository {
  SaveRepository(this._storage);
  final SaveStorage _storage;
  SaveData _data = const SaveData();
  SaveData get data => _data;

  Future<SaveData> load() async {
    try {
      _data = SaveData.decode(await _storage.read());
    } catch (_) {
      _data = const SaveData();
    }
    return _data;
  }

  Future<SaveData> update(SaveData Function(SaveData) change) async {
    _data = change(_data);
    try {
      await _storage.write(_data.encode());
    } catch (_) {/* sin almacenamiento: sigue en memoria */}
    return _data;
  }
}
