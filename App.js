import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Keyboard,
  ScrollView,
  Platform,
  Alert
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function App() {
  const [task, setTask] = useState('');
  const [taskItems, setTaskItems] = useState([]);

  const handleAddTask = () => {
    if (!task.trim()) return;
    Keyboard.dismiss();
    setTaskItems([...taskItems, { id: Date.now().toString(), text: task, completed: false }]);
    setTask('');
  };

  const completeTask = (index) => {
    let itemsCopy = [...taskItems];
    itemsCopy[index].completed = !itemsCopy[index].completed;
    setTaskItems(itemsCopy);
  };

  const deleteTask = (index) => {
    let itemsCopy = [...taskItems];
    itemsCopy.splice(index, 1);
    setTaskItems(itemsCopy);
  };

  return (
    <View style={styles.container}>
      {/* Today's Tasks */}
      <View style={styles.tasksWrapper}>
        <Text style={styles.sectionTitle}>Today's Tasks</Text>

        <ScrollView style={styles.items} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
          {
            taskItems.length === 0 ? (
              <Text style={styles.emptyText}>No tasks yet. Add one below!</Text>
            ) : (
              taskItems.map((item, index) => {
                return (
                  <TouchableOpacity key={item.id} onPress={() => completeTask(index)} style={styles.itemContainer}>
                    <View style={styles.item}>
                      <View style={styles.itemLeft}>
                        <View style={[styles.square, item.completed && styles.squareCompleted]}></View>
                        <Text style={[styles.itemText, item.completed && styles.itemTextCompleted]}>{item.text}</Text>
                      </View>
                      <TouchableOpacity onPress={() => deleteTask(index)}>
                        <View style={styles.circular}>
                          <Text style={styles.deleteText}>x</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                )
              })
            )
          }
        </ScrollView>
      </View>

      {/* Write a task */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.writeTaskWrapper}
      >
        <TextInput
          style={styles.input}
          placeholder={'Write a task'}
          value={task}
          onChangeText={text => setTask(text)}
        />
        <TouchableOpacity onPress={handleAddTask}>
          <View style={styles.addWrapper}>
            <Text style={styles.addText}>+</Text>
          </View>
        </TouchableOpacity>
      </KeyboardAvoidingView>

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8EAED',
  },
  tasksWrapper: {
    paddingTop: 80,
    paddingHorizontal: 20,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#1A1A1A',
  },
  items: {
    marginTop: 10,
  },
  emptyText: {
    marginTop: 20,
    textAlign: 'center',
    color: '#A0A0A0',
    fontSize: 16,
  },
  writeTaskWrapper: {
    position: 'absolute',
    bottom: 40,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  input: {
    paddingVertical: 15,
    paddingHorizontal: 15,
    backgroundColor: '#FFF',
    borderRadius: 60,
    borderColor: '#C0C0C0',
    borderWidth: 1,
    width: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addWrapper: {
    width: 60,
    height: 60,
    backgroundColor: '#FFF',
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: '#C0C0C0',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addText: {
    fontSize: 30,
    color: '#C0C0C0',
  },
  itemContainer: {
    marginBottom: 20,
  },
  item: {
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  square: {
    width: 24,
    height: 24,
    backgroundColor: '#55BCF6',
    opacity: 0.4,
    borderRadius: 5,
    marginRight: 15,
  },
  squareCompleted: {
    backgroundColor: '#55BCF6',
    opacity: 1,
  },
  itemText: {
    maxWidth: '80%',
  },
  itemTextCompleted: {
    textDecorationLine: 'line-through',
    color: '#D0D0D0',
  },
  circular: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderColor: '#FF5555',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: '#FF5555',
    fontSize: 10,
    fontWeight: 'bold',
    lineHeight: 12,
  }
});
